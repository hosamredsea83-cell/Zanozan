import React, { useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Coins,
  Percent,
  TrendingUp
} from 'lucide-react';
import type { Activity, ExternalOwnerProfitMargin } from '../../../types/activity';
import {
  computeExternalOwnerProfitBreakdown,
  formatExternalProfitMarginLabel
} from '../../../utils/externalOwnerProfit';

interface DirectProfitMarginPanelProps {
  formData: Activity;
  setFormData: React.Dispatch<React.SetStateAction<Activity>>;
  entityDefiniteNoun: string;
  creatorUserId?: string;
  creatorDisplayName: string;
  hasValidationError?: boolean;
  validationMessage?: string;
  variant?: 'full' | 'compact';
  onAppliedCalculatedPrice?: (msg: string) => void;
}

export const DirectProfitMarginPanel: React.FC<DirectProfitMarginPanelProps> = ({
  formData,
  setFormData,
  entityDefiniteNoun,
  creatorUserId = 'user-ahmed',
  creatorDisplayName,
  hasValidationError = false,
  validationMessage,
  variant = 'full',
  onAppliedCalculatedPrice
}) => {
  const margin: ExternalOwnerProfitMargin = formData.supplierCustody?.creatorProfitMargin ?? {
    profitType: 'percentage',
    profitValueEGP: 0,
    profitValueEUR: 0,
    calculationBasis: 'deduct_from_selling_price'
  };

  const breakdown = computeExternalOwnerProfitBreakdown(formData.pricing, margin);

  const [showReverseCalc, setShowReverseCalc] = useState(false);
  const [supplierCostEGP, setSupplierCostEGP] = useState<string>('');
  const [supplierCostEUR, setSupplierCostEUR] = useState<string>('');

  const updateMargin = (patch: Partial<ExternalOwnerProfitMargin>) => {
    setFormData((prev) => {
      const currentMargin: ExternalOwnerProfitMargin = prev.supplierCustody?.creatorProfitMargin ?? {
        profitType: 'percentage',
        profitValueEGP: 0,
        profitValueEUR: 0,
        calculationBasis: 'deduct_from_selling_price'
      };
      const nextMargin: ExternalOwnerProfitMargin = {
        ...currentMargin,
        ...patch,
        updatedAt: new Date().toISOString()
      };
      return {
        ...prev,
        supplierCustody: {
          isExternalSupplier: true,
          supplierId: prev.supplierCustody?.supplierId || prev.owner?.id || '',
          supplierStatus: prev.supplierCustody?.supplierStatus || 'pending_signup',
          addedByUserId: prev.supplierCustody?.addedByUserId || creatorUserId,
          addedByUserName: prev.supplierCustody?.addedByUserName || creatorDisplayName,
          addedByCompanyName: prev.supplierCustody?.addedByCompanyName,
          claimedUserId: prev.supplierCustody?.claimedUserId,
          claimedAt: prev.supplierCustody?.claimedAt,
          creatorProfitMargin: nextMargin
        }
      };
    });
  };

  const handleSelectProfitType = (nextType: 'percentage' | 'fixed_amount') => {
    if (nextType === margin.profitType) return;
    if (nextType === 'percentage') {
      updateMargin({
        profitType: 'percentage',
        profitValueEGP: 0,
        profitValueEUR: 0
      });
    } else {
      updateMargin({
        profitType: 'fixed_amount',
        profitValueEGP: 0,
        profitValueEUR: 0
      });
    }
  };

  const handleApplySupplierCostPlusMargin = () => {
    const netEGP = Math.max(0, Number(supplierCostEGP) || 0);
    const netEUR = Math.max(0, Number(supplierCostEUR) || 0);
    if (netEGP <= 0 && netEUR <= 0) return;

    const round2 = (v: number) => Math.round(v * 100) / 100;
    let nextSellEGP = formData.pricing?.egyptianB2C?.adultEGP || 0;
    let nextSellEUR = formData.pricing?.foreignerB2C?.adultEUR || 0;

    if (margin.profitType === 'percentage') {
      const pctEGP = Math.max(0, Math.min(95, Number(margin.profitValueEGP) || 0));
      const pctEUR = Math.max(
        0,
        Math.min(95, Number(margin.profitValueEUR ?? margin.profitValueEGP) || 0)
      );
      if (netEGP > 0) {
        nextSellEGP = round2(pctEGP > 0 ? netEGP / (1 - pctEGP / 100) : netEGP);
      }
      if (netEUR > 0) {
        nextSellEUR = round2(pctEUR > 0 ? netEUR / (1 - pctEUR / 100) : netEUR);
      }
    } else {
      if (netEGP > 0) {
        nextSellEGP = round2(netEGP + Math.max(0, Number(margin.profitValueEGP) || 0));
      }
      if (netEUR > 0) {
        nextSellEUR = round2(netEUR + Math.max(0, Number(margin.profitValueEUR) || 0));
      }
    }

    setFormData((prev) => ({
      ...prev,
      pricing: {
        ...prev.pricing,
        egyptianB2C: {
          ...prev.pricing.egyptianB2C,
          adultEGP: netEGP > 0 ? nextSellEGP : prev.pricing.egyptianB2C.adultEGP
        },
        foreignerB2C: {
          ...prev.pricing.foreignerB2C,
          adultEUR: netEUR > 0 ? nextSellEUR : prev.pricing.foreignerB2C.adultEUR
        }
      }
    }));

    setShowReverseCalc(false);
    onAppliedCalculatedPrice?.(
      `✓ تم تحديث سعر البيع النهائي للعميل ليشمل صافي المالك + هامش ربحك المباشر`
    );
  };

  const ownerName = formData.owner?.name || 'المالك الخارجي';
  const pctUnified = Number(margin.profitValueEGP || margin.profitValueEUR || 0);

  return (
    <div
      className={`rounded-xl border p-3.5 space-y-3 text-right transition-colors ${
        hasValidationError
          ? 'bg-rose-950/35 border-rose-500/70'
          : breakdown.hasValidMargin
            ? 'bg-emerald-950/20 border-emerald-500/40'
            : 'bg-amber-950/20 border-amber-500/45'
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-slate-800/80 pb-2.5">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-bold text-white">
            <TrendingUp
              className={`w-4 h-4 shrink-0 ${
                hasValidationError
                  ? 'text-rose-400'
                  : breakdown.hasValidMargin
                    ? 'text-emerald-400'
                    : 'text-amber-400'
              }`}
            />
            <span>هامش الربح المباشر لصاحب الصفحة</span>
          </div>
          <p className="text-[11px] text-slate-300 leading-relaxed">
            بما أن مالك {entityDefiniteNoun} ليس صاحب الحساب الحالي ({ownerName})، يجب تحديد هامش ربحك المباشر قبل الحفظ.
          </p>
        </div>

        <span
          className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${
            hasValidationError
              ? 'bg-rose-950/80 border-rose-500/50 text-rose-200'
              : breakdown.hasValidMargin
                ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
                : 'bg-amber-950/80 border-amber-500/50 text-amber-300'
          }`}
        >
          {breakdown.hasValidMargin ? (
            <>
              <CheckCircle2 className="w-3 h-3" />
              <span>{formatExternalProfitMarginLabel(margin)}</span>
            </>
          ) : (
            <>
              <AlertTriangle className="w-3 h-3" />
              <span>إلزامي</span>
            </>
          )}
        </span>
      </div>

      {hasValidationError && validationMessage && (
        <div className="bg-rose-950/70 border border-rose-500/40 rounded-lg px-2.5 py-2 text-[11px] text-rose-200 flex items-center gap-1.5 font-medium">
          <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          <span>{validationMessage}</span>
        </div>
      )}

      {/* Profit Type Selector */}
      <div className="space-y-1.5">
        <span className="text-[11px] font-semibold text-slate-300 block">
          نوع هامش الربح المباشر:
        </span>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleSelectProfitType('percentage')}
            className={`py-2 px-2.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              margin.profitType === 'percentage'
                ? 'bg-cyan-600 text-white border-cyan-400 shadow-sm'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
            }`}
          >
            <Percent className="w-3.5 h-3.5" />
            <span>نسبة مئوية (%)</span>
          </button>
          <button
            type="button"
            onClick={() => handleSelectProfitType('fixed_amount')}
            className={`py-2 px-2.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              margin.profitType === 'fixed_amount'
                ? 'bg-cyan-600 text-white border-cyan-400 shadow-sm'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
            }`}
          >
            <Coins className="w-3.5 h-3.5" />
            <span>مبلغ ثابت (ج.م / €)</span>
          </button>
        </div>
      </div>

      {/* Profit Value Inputs */}
      {margin.profitType === 'percentage' ? (
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold text-slate-300 block">
            نسبة هامش الربح المباشر من سعر الحجز (%) *
          </label>
          <div className="relative">
            <input
              type="number"
              min={0}
              max={100}
              step="0.5"
              value={pctUnified > 0 ? pctUnified : ''}
              onChange={(e) => {
                const parsed = Math.max(0, Math.min(100, parseFloat(e.target.value) || 0));
                updateMargin({
                  profitType: 'percentage',
                  profitValueEGP: parsed,
                  profitValueEUR: parsed
                });
              }}
              placeholder="مثال: 15"
              className={`w-full bg-slate-900 border rounded-lg pr-3 pl-9 py-2 text-xs font-mono text-white focus:outline-none ${
                hasValidationError
                  ? 'border-rose-500/70 focus:border-rose-400'
                  : 'border-slate-700 focus:border-cyan-500'
              }`}
            />
            <span className="absolute left-3 top-2 text-xs font-mono text-cyan-400 font-bold">
              %
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {[10, 15, 20, 25].map((presetPct) => (
              <button
                key={presetPct}
                type="button"
                onClick={() =>
                  updateMargin({
                    profitType: 'percentage',
                    profitValueEGP: presetPct,
                    profitValueEUR: presetPct
                  })
                }
                className={`px-2 py-0.5 rounded text-[10px] font-mono border cursor-pointer transition-colors ${
                  pctUnified === presetPct
                    ? 'bg-cyan-600/30 border-cyan-400 text-cyan-200 font-bold'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                }`}
              >
                {presetPct}%
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div>
            <label className="text-[11px] font-bold text-slate-300 block mb-1">
              الربح للمصريين (ج.م) {breakdown.sellEGP > 0 ? '*' : ''}
            </label>
            <input
              type="number"
              min={0}
              step="10"
              value={margin.profitValueEGP > 0 ? margin.profitValueEGP : ''}
              onChange={(e) =>
                updateMargin({
                  profitType: 'fixed_amount',
                  profitValueEGP: Math.max(0, parseFloat(e.target.value) || 0)
                })
              }
              placeholder="مثال: 150"
              className={`w-full bg-slate-900 border rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none ${
                hasValidationError && breakdown.sellEGP > 0 && (margin.profitValueEGP || 0) <= 0
                  ? 'border-rose-500/70 focus:border-rose-400'
                  : 'border-slate-700 focus:border-cyan-500'
              }`}
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-slate-300 block mb-1">
              الربح للأجانب (€) {breakdown.sellEUR > 0 ? '*' : ''}
            </label>
            <input
              type="number"
              min={0}
              step="1"
              value={margin.profitValueEUR > 0 ? margin.profitValueEUR : ''}
              onChange={(e) =>
                updateMargin({
                  profitType: 'fixed_amount',
                  profitValueEUR: Math.max(0, parseFloat(e.target.value) || 0)
                })
              }
              placeholder="مثال: 5"
              className={`w-full bg-slate-900 border rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none ${
                hasValidationError && breakdown.sellEUR > 0 && (margin.profitValueEUR || 0) <= 0
                  ? 'border-rose-500/70 focus:border-rose-400'
                  : 'border-slate-700 focus:border-cyan-500'
              }`}
            />
          </div>
        </div>
      )}

      {/* Live Financial Breakdown */}
      {(breakdown.sellEGP > 0 || breakdown.sellEUR > 0) && (
        <div
          className={`grid gap-2 font-mono tabular-nums ${
            variant === 'compact' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {breakdown.sellEGP > 0 && (
            <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5 space-y-1 text-[11px]">
              <div className="font-sans text-[10px] font-bold text-slate-400">
                توزيع السعر المصري (EGP)
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span className="font-sans">سعر البيع للعميل:</span>
                <span>{breakdown.sellEGP.toLocaleString()} ج.م</span>
              </div>
              <div className="flex items-center justify-between text-emerald-300 font-bold">
                <span className="font-sans">هامش ربحك المباشر ({creatorDisplayName}):</span>
                <span>+{breakdown.profitEGP.toLocaleString()} ج.م</span>
              </div>
              <div className="flex items-center justify-between text-amber-300 font-bold pt-1 border-t border-slate-800">
                <span className="font-sans">صافي حصة المالك ({ownerName}):</span>
                <span>{breakdown.ownerNetEGP.toLocaleString()} ج.م</span>
              </div>
            </div>
          )}

          {breakdown.sellEUR > 0 && (
            <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5 space-y-1 text-[11px]">
              <div className="font-sans text-[10px] font-bold text-slate-400">
                توزيع السعر الأجنبي (€ EUR)
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span className="font-sans">سعر البيع للعميل:</span>
                <span>€{breakdown.sellEUR.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between text-emerald-300 font-bold">
                <span className="font-sans">هامش ربحك المباشر ({creatorDisplayName}):</span>
                <span>+€{breakdown.profitEUR.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between text-amber-300 font-bold pt-1 border-t border-slate-800">
                <span className="font-sans">صافي حصة المالك ({ownerName}):</span>
                <span>€{breakdown.ownerNetEUR.toLocaleString()}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Optional Calculator: Compute Selling Price from Supplier Net */}
      {variant === 'full' && (
        <div className="pt-1 border-t border-slate-800/80">
          <button
            type="button"
            onClick={() => setShowReverseCalc((v) => !v)}
            className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>
              {showReverseCalc
                ? 'إخفاء حاسبة صافي المالك'
                : 'حاسبة سريعة: احسب سعر العميل من صافي المالك + ربحك'}
            </span>
          </button>

          {showReverseCalc && (
            <div className="mt-2 p-2.5 bg-slate-900 border border-cyan-500/30 rounded-lg space-y-2 text-[11px]">
              <p className="text-slate-300 leading-relaxed">
                أدخل الصافي المطلوب للمالك وسيرفع النظام سعر البيع في «التسعير» تلقائياً بمقدار هامش ربحك:
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">
                    صافي المالك (ج.م)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={supplierCostEGP}
                    onChange={(e) => setSupplierCostEGP(e.target.value)}
                    placeholder="مثال: 850"
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-xs font-mono text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">
                    صافي المالك (€)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={supplierCostEUR}
                    onChange={(e) => setSupplierCostEUR(e.target.value)}
                    placeholder="مثال: 25"
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-xs font-mono text-white"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={handleApplySupplierCostPlusMargin}
                className="w-full py-1.5 px-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-md font-bold text-[11px] cursor-pointer transition-colors"
              >
                اعتماد سعر البيع للعميل (صافي المالك + الهامش)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
