import React from 'react';
import { Users } from 'lucide-react';
import {
  type CostAudienceAgeBreakdown,
  type CostCalculationMethod,
  type CostCurrency,
  type CostScope,
  type PerPersonCostBreakdown,
  COST_CURRENCY_OPTIONS,
  createEmptyPerPersonBreakdown
} from '../../types/operationalCost';

export interface SharedCostCalculationBlockProps {
  scope: CostScope;
  calculationMethod: CostCalculationMethod;
  unitAmount: number;
  currency: CostCurrency;
  perPersonBreakdown?: PerPersonCostBreakdown;
  eurToEgpRate?: number;
  onChangeUnitAmount: (val: number) => void;
  onChangeCurrency: (val: CostCurrency) => void;
  onChangePerPersonBreakdown: (next: PerPersonCostBreakdown) => void;
}

const AGE_PRICE_ROWS: Array<{
  key: 'adult' | 'child' | 'infant';
  label: string;
  priceField: 'adultPrice' | 'childPrice' | 'infantPrice';
}> = [
  { key: 'adult', label: 'فرد (بالغ)', priceField: 'adultPrice' },
  { key: 'child', label: 'طفل', priceField: 'childPrice' },
  { key: 'infant', label: 'رضيع', priceField: 'infantPrice' }
];

function getCurrencySymbol(code: CostCurrency): string {
  if (code === 'USD') return '$';
  if (code === 'EUR') return '€';
  return 'ج.م';
}

export const SharedCostCalculationBlock: React.FC<SharedCostCalculationBlockProps> = ({
  calculationMethod,
  unitAmount,
  currency,
  perPersonBreakdown,
  onChangeUnitAmount,
  onChangeCurrency,
  onChangePerPersonBreakdown
}) => {
  const safeCurrency: CostCurrency =
    currency === 'USD' || currency === 'EUR' ? currency : 'EGP';

  // Mode 1: على مستوى الرحلة — التكلفة الإجمالية للرحلة فقط بعملتها بدون حقل عدد
  if (calculationMethod === 'fixed_per_run') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end bg-slate-900/60 border border-slate-800 rounded-xl p-3">
        <div className="sm:col-span-7 space-y-1">
          <label className="text-[11px] font-semibold text-slate-300 block">
            التكلفة على مستوى الرحلة <span className="text-rose-400">*</span>
          </label>
          <input
            type="number"
            min={0}
            step="any"
            value={unitAmount || ''}
            placeholder="0"
            onChange={(e) => onChangeUnitAmount(Math.max(0, parseFloat(e.target.value) || 0))}
            className="w-full min-h-[38px] bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs font-mono tabular-nums text-white focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="sm:col-span-5 space-y-1">
          <label className="text-[11px] font-semibold text-slate-300 block">العملة</label>
          <select
            value={safeCurrency}
            onChange={(e) => onChangeCurrency(e.target.value as CostCurrency)}
            className="w-full min-h-[38px] bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
          >
            {COST_CURRENCY_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    );
  }

  // Mode 2: بالفرد — تسجيل تكلفة الفرد فقط قبل أداء الرحلة (بدون كمية وبدون إجمالي)
  const breakdown = perPersonBreakdown || createEmptyPerPersonBreakdown('EUR', 'EGP');
  const egCurr: CostCurrency = breakdown.egyptianCurrency ?? 'EGP';
  const fgCurr: CostCurrency = breakdown.foreignerCurrency ?? 'EUR';

  const updatePriceCell = (
    audience: 'egyptian' | 'foreigner',
    field: 'adultPrice' | 'childPrice' | 'infantPrice',
    rawValue: string
  ) => {
    const numeric = Math.max(0, parseFloat(rawValue) || 0);
    const currentTier: CostAudienceAgeBreakdown = breakdown[audience];
    onChangePerPersonBreakdown({
      ...breakdown,
      [audience]: {
        ...currentTier,
        [field]: numeric,
        adultQty: 0,
        childQty: 0,
        infantQty: 0
      }
    });
  };

  const renderAudienceCard = (audience: 'egyptian' | 'foreigner') => {
    const isEg = audience === 'egyptian';
    const data = breakdown[audience];
    const cardCurrency = isEg ? egCurr : fgCurr;
    const currSymbol = getCurrencySymbol(cardCurrency);

    return (
      <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
          <div className="flex items-center gap-1.5">
            <Users className={`w-3.5 h-3.5 ${isEg ? 'text-emerald-400' : 'text-cyan-400'}`} />
            <span className="text-xs font-bold text-white">
              {isEg ? 'مصري (بالفرد / طفل / رضيع)' : 'أجنبي (بالفرد / طفل / رضيع)'}
            </span>
          </div>

          <select
            value={cardCurrency}
            onChange={(e) => {
              const nextCurrency = e.target.value as CostCurrency;
              onChangePerPersonBreakdown({
                ...breakdown,
                ...(isEg
                  ? { egyptianCurrency: nextCurrency }
                  : { foreignerCurrency: nextCurrency })
              });
            }}
            className={`bg-slate-900 border border-slate-700 rounded-md px-2 py-0.5 text-[11px] font-mono focus:outline-none focus:border-cyan-500 cursor-pointer ${
              isEg ? 'text-emerald-300' : 'text-cyan-300'
            }`}
          >
            {COST_CURRENCY_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.code} ({opt.symbol})
              </option>
            ))}
          </select>
        </div>

        {/* Column Headings — Price Only (No Quantity, No Total) */}
        <div className="grid grid-cols-12 gap-2 text-[10px] text-slate-400 px-0.5">
          <span className="col-span-5">الفئة</span>
          <span className="col-span-7">تكلفة الفرد قبل الرحلة ({currSymbol})</span>
        </div>

        {/* 3 Age Rows: فرد (بالغ) · طفل · رضيع */}
        <div className="space-y-1.5">
          {AGE_PRICE_ROWS.map((row) => {
            const priceVal = data[row.priceField] || 0;
            return (
              <div key={row.key} className="grid grid-cols-12 gap-2 items-center">
                <span className="col-span-5 text-xs font-semibold text-slate-200 truncate">
                  {row.label}
                </span>
                <div className="col-span-7">
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={priceVal || ''}
                    placeholder="0"
                    onChange={(e) => updatePriceCell(audience, row.priceField, e.target.value)}
                    className="w-full min-h-[34px] bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs font-mono tabular-nums text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-2 bg-slate-900/50 border border-slate-800 rounded-xl p-3">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        {renderAudienceCard('egyptian')}
        {renderAudienceCard('foreigner')}
      </div>
      <p className="text-[11px] text-slate-400 px-1">
        تُحدد هنا تكلفة الفرد فقط قبل أداء الرحلة (بدون كمية أو إجمالي)، وتُحسب الكميات والأرباح تلقائياً بعد تنفيذ الرحلة.
      </p>
    </div>
  );
};
