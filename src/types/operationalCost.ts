import type { Activity } from './activity';
import type { EntityAuditTrail } from './audit';
import {
  computeExternalEquipmentFee,
  type ExternalEquipmentFeeTier
} from './equipment';
import {
  computePlatformServiceFee,
  computePlatformTax,
  type PlatformPricingSettings
} from '../components/pricing/PricingToolManager';
import {
  applySeasonalDiscountAmount,
  findActiveSeasonalDiscount,
  getTodayIsoDate
} from '../utils/bookingPricing';

export type CostScope = 'internal' | 'external';

export type InternalCostCategory = 'crew' | 'fuel' | 'other';
export type ExternalCostCategory = 'transport' | 'reps' | 'external_crew';
export type CostCategory = InternalCostCategory | ExternalCostCategory;

export type CostCalculationMethod = 'fixed_per_run' | 'per_person' | 'percent_of_price';
export type CostCurrency = 'EGP' | 'USD' | 'EUR';
export type CostEntityType = 'activity' | 'trip';

export interface CurrencyTotals {
  EGP: number;
  USD: number;
  EUR: number;
}

export const COST_CURRENCY_OPTIONS: Array<{
  code: CostCurrency;
  label: string;
  shortLabel: string;
  symbol: string;
}> = [
  { code: 'EGP', label: 'جنيه مصري (EGP)', shortLabel: 'جنيه مصري', symbol: 'ج.م' },
  { code: 'USD', label: 'دولار أمريكي (USD)', shortLabel: 'دولار', symbol: '$' },
  { code: 'EUR', label: 'يورو (EUR)', shortLabel: 'يورو', symbol: '€' }
];

export function createEmptyCurrencyTotals(): CurrencyTotals {
  return { EGP: 0, USD: 0, EUR: 0 };
}

export function addCurrencyAmount(
  totals: CurrencyTotals,
  currency: CostCurrency | undefined,
  amount: number
): void {
  const code: CostCurrency = currency === 'USD' || currency === 'EUR' ? currency : 'EGP';
  totals[code] += Number.isFinite(amount) ? amount : 0;
}

export function mergeCurrencyTotals(a: CurrencyTotals, b: CurrencyTotals): CurrencyTotals {
  return {
    EGP: (a.EGP || 0) + (b.EGP || 0),
    USD: (a.USD || 0) + (b.USD || 0),
    EUR: (a.EUR || 0) + (b.EUR || 0)
  };
}

export function formatCurrencyAmount(amount: number, currency: CostCurrency = 'EGP'): string {
  const rounded = Math.round((Number.isFinite(amount) ? amount : 0) * 100) / 100;
  const formatted = rounded.toLocaleString('en-US', { maximumFractionDigits: 2 });
  if (currency === 'USD') return `${formatted} دولار ($)`;
  if (currency === 'EUR') return `${formatted} يورو (€)`;
  return `${formatted} ج.م`;
}

export function formatCurrencyCompact(amount: number, currency: CostCurrency = 'EGP'): string {
  const rounded = Math.round((Number.isFinite(amount) ? amount : 0) * 100) / 100;
  const formatted = rounded.toLocaleString('en-US', { maximumFractionDigits: 2 });
  if (currency === 'USD') return `$${formatted}`;
  if (currency === 'EUR') return `€${formatted}`;
  return `${formatted} ج.م`;
}

export function getNonZeroCurrencyEntries(
  totals: CurrencyTotals
): Array<{ currency: CostCurrency; amount: number; formatted: string; compact: string }> {
  const order: CostCurrency[] = ['EGP', 'USD', 'EUR'];
  return order
    .map((code) => {
      const amt = Math.round((totals[code] || 0) * 100) / 100;
      return {
        currency: code,
        amount: amt,
        formatted: formatCurrencyAmount(amt, code),
        compact: formatCurrencyCompact(amt, code)
      };
    })
    .filter((entry) => Math.abs(entry.amount) > 0);
}

export function formatMultiCurrencyTotals(
  totals: CurrencyTotals,
  emptyText = '0'
): string {
  const entries = getNonZeroCurrencyEntries(totals);
  if (entries.length === 0) return emptyText;
  return entries.map((e) => e.compact).join(' + ');
}

export type EconomicsSegmentKey =
  | 'egyptianB2C'
  | 'foreignerB2C'
  | 'egyptianB2B'
  | 'foreignerB2B'
  | 'privateGroup';

export type DepositSettlementMode = 'proportional' | 'on_full_payment';

export interface CostAudienceAgeBreakdown {
  adultPrice: number;
  adultQty: number;
  childPrice: number;
  childQty: number;
  infantPrice: number;
  infantQty: number;
}

export interface PerPersonCostBreakdown {
  egyptian: CostAudienceAgeBreakdown;
  foreigner: CostAudienceAgeBreakdown;
  egyptianCurrency?: CostCurrency;
  foreignerCurrency?: CostCurrency;
}

export interface OperationalCostLineItem {
  id: string;
  scope: CostScope;
  category: CostCategory;
  /** معرف البند أو نوع الشريك من المرجع الموحد */
  catalogRefId?: string;
  catalogRefName?: string;
  title: string;
  calculationMethod: CostCalculationMethod;
  currency: CostCurrency;
  unitAmount: number;
  quantity: number;
  unitLabel?: string;
  notes?: string;
  assignedProfileId?: string;
  assignedProfileName?: string;
  /**
   * تفصيل احتساب التكلفة بالفرد: السعر × الكمية (مصري وأجنبي × بالغ وطفل ورضيع)
   */
  perPersonBreakdown?: PerPersonCostBreakdown;
  /**
   * 'external_equipment_tiered' يقرأ أسعار الفرد/الطفل/الرضيع/المجموعة الخاصة للمعدة الخارجية
   * (ج.م للمصريين و€ للأجانب) بدلاً من مبلغ موحد
   */
  pricingRule?: 'standard' | 'external_equipment_tiered';
  externalEquipmentId?: string;
  tieredRates?: ExternalEquipmentFeeTier;
  /** صرف حصة السائق فقط عند وجود توصيل فعلي بالحجز */
  requiresPickupOnly?: boolean;
  /** صرف عمولة المندوب فقط للحجوزات القادمة عبر مندوب */
  delegateBookingOnly?: boolean;
}

export function createEmptyPerPersonBreakdown(
  foreignerCurrency: CostCurrency = 'EUR',
  egyptianCurrency: CostCurrency = 'EGP'
): PerPersonCostBreakdown {
  return {
    egyptian: {
      adultPrice: 0,
      adultQty: 0,
      childPrice: 0,
      childQty: 0,
      infantPrice: 0,
      infantQty: 0
    },
    foreigner: {
      adultPrice: 0,
      adultQty: 0,
      childPrice: 0,
      childQty: 0,
      infantPrice: 0,
      infantQty: 0
    },
    egyptianCurrency,
    foreignerCurrency
  };
}

export function computePerPersonBreakdownNative(
  breakdown: PerPersonCostBreakdown | undefined
) {
  const eg = breakdown?.egyptian;
  const fg = breakdown?.foreigner;
  const egyptianCurrency: CostCurrency = breakdown?.egyptianCurrency ?? 'EGP';
  const foreignerCurrency: CostCurrency = breakdown?.foreignerCurrency ?? 'EUR';

  const egAdultQty = Math.max(0, eg?.adultQty || 0);
  const egChildQty = Math.max(0, eg?.childQty || 0);
  const egInfantQty = Math.max(0, eg?.infantQty || 0);
  const egAdultNative = Math.max(0, eg?.adultPrice || 0) * egAdultQty;
  const egChildNative = Math.max(0, eg?.childPrice || 0) * egChildQty;
  const egInfantNative = Math.max(0, eg?.infantPrice || 0) * egInfantQty;
  const egyptianQty = egAdultQty + egChildQty + egInfantQty;
  const egyptianTotalNative = egAdultNative + egChildNative + egInfantNative;

  const fgAdultQty = Math.max(0, fg?.adultQty || 0);
  const fgChildQty = Math.max(0, fg?.childQty || 0);
  const fgInfantQty = Math.max(0, fg?.infantQty || 0);
  const fgAdultNative = Math.max(0, fg?.adultPrice || 0) * fgAdultQty;
  const fgChildNative = Math.max(0, fg?.childPrice || 0) * fgChildQty;
  const fgInfantNative = Math.max(0, fg?.infantPrice || 0) * fgInfantQty;
  const foreignerQty = fgAdultQty + fgChildQty + fgInfantQty;
  const foreignerTotalNative = fgAdultNative + fgChildNative + fgInfantNative;

  const totalsByCurrency = createEmptyCurrencyTotals();
  addCurrencyAmount(totalsByCurrency, egyptianCurrency, egyptianTotalNative);
  addCurrencyAmount(totalsByCurrency, foreignerCurrency, foreignerTotalNative);

  return {
    egyptianCurrency,
    egyptianAdultNative: egAdultNative,
    egyptianChildNative: egChildNative,
    egyptianInfantNative: egInfantNative,
    egyptianQty,
    egyptianTotalNative,
    foreignerCurrency,
    foreignerAdultNative: fgAdultNative,
    foreignerChildNative: fgChildNative,
    foreignerInfantNative: fgInfantNative,
    foreignerQty,
    foreignerTotalNative,
    totalsByCurrency,
    totalQty: egyptianQty + foreignerQty
  };
}

export function computePerPersonBreakdownEGP(
  breakdown: PerPersonCostBreakdown | undefined,
  eurToEgpRate: number
) {
  const rate = eurToEgpRate > 0 ? eurToEgpRate : 52;
  const usdRate = 50;
  const native = computePerPersonBreakdownNative(breakdown);
  const egFactor =
    native.egyptianCurrency === 'EUR' ? rate : native.egyptianCurrency === 'USD' ? usdRate : 1;
  const fgFactor =
    native.foreignerCurrency === 'EUR' ? rate : native.foreignerCurrency === 'USD' ? usdRate : 1;

  const egyptianTotalEGP = native.egyptianTotalNative * egFactor;
  const foreignerTotalEGP = native.foreignerTotalNative * fgFactor;
  const totalEGP = egyptianTotalEGP + foreignerTotalEGP;

  return {
    egyptianAdultEGP: native.egyptianAdultNative * egFactor,
    egyptianChildEGP: native.egyptianChildNative * egFactor,
    egyptianInfantEGP: native.egyptianInfantNative * egFactor,
    egyptianQty: native.egyptianQty,
    egyptianTotalNative: native.egyptianTotalNative,
    egyptianTotalEGP,
    egyptianCurrency: native.egyptianCurrency,
    foreignerAdultNative: native.foreignerAdultNative,
    foreignerChildNative: native.foreignerChildNative,
    foreignerInfantNative: native.foreignerInfantNative,
    foreignerQty: native.foreignerQty,
    foreignerTotalNative: native.foreignerTotalNative,
    foreignerTotalEGP,
    foreignerCurrency: native.foreignerCurrency,
    totalsByCurrency: native.totalsByCurrency,
    totalQty: native.totalQty,
    totalEGP
  };
}

export function hasPerPersonConfiguredRates(
  breakdown: PerPersonCostBreakdown | undefined
): boolean {
  if (!breakdown) return false;
  const eg = breakdown.egyptian;
  const fg = breakdown.foreigner;
  return (
    (eg?.adultPrice || 0) > 0 ||
    (eg?.childPrice || 0) > 0 ||
    (eg?.infantPrice || 0) > 0 ||
    (fg?.adultPrice || 0) > 0 ||
    (fg?.childPrice || 0) > 0 ||
    (fg?.infantPrice || 0) > 0
  );
}

export function getPerPersonConfiguredRatesSummary(
  breakdown: PerPersonCostBreakdown | undefined
): {
  egyptianCurrency: CostCurrency;
  foreignerCurrency: CostCurrency;
  egyptianParts: string[];
  foreignerParts: string[];
} {
  const egCurr: CostCurrency = breakdown?.egyptianCurrency ?? 'EGP';
  const fgCurr: CostCurrency = breakdown?.foreignerCurrency ?? 'EUR';
  const eg = breakdown?.egyptian;
  const fg = breakdown?.foreigner;

  const collect = (
    tier: CostAudienceAgeBreakdown | undefined,
    curr: CostCurrency
  ): string[] => {
    if (!tier) return [];
    const parts: string[] = [];
    if ((tier.adultPrice || 0) > 0) {
      parts.push(`فرد ${formatCurrencyCompact(tier.adultPrice, curr)}`);
    }
    if ((tier.childPrice || 0) > 0) {
      parts.push(`طفل ${formatCurrencyCompact(tier.childPrice, curr)}`);
    }
    if ((tier.infantPrice || 0) > 0) {
      parts.push(`رضيع ${formatCurrencyCompact(tier.infantPrice, curr)}`);
    }
    return parts;
  };

  return {
    egyptianCurrency: egCurr,
    foreignerCurrency: fgCurr,
    egyptianParts: collect(eg, egCurr),
    foreignerParts: collect(fg, fgCurr)
  };
}

export interface ActualRunCostRecord {
  id: string;
  runDate: string;
  segment: EconomicsSegmentKey;
  paxCount: number;
  revenueEGP: number;
  internalCostEGP: number;
  externalCostEGP: number;
  totalCostEGP: number;
  netProfitEGP: number;
  notes?: string;
}

export interface CostProfileEntityRef {
  entityId: string;
  entityType: CostEntityType;
  entityName: string;
}

export interface ActivityCostProfile {
  id: string;
  ownerId: string;
  /** اسم اختياري لملف التشغيل (مثل: تشغيل موسم الشتاء / تسعيرة نوفمبر) */
  profileName?: string;
  /** تاريخ سريان / تشغيل الملف (YYYY-MM-DD) */
  effectiveDate?: string;
  /** تاريخ انتهاء السريان (اختياري) */
  effectiveEndDate?: string;
  /** الأنشطة والرحلات المرتبطة بهذا الملف (ملف تشغيل واحد لأكثر من نشاط/رحلة) */
  linkedEntities?: CostProfileEntityRef[];
  /** النشاط أو الرحلة الأساسية للتوافق مع البيانات القديمة */
  entityId: string;
  entityType: CostEntityType;
  entityName: string;
  eurToEgpRate: number;
  defaultExpectedPax: number;
  depositSettlementMode?: DepositSettlementMode;
  items: OperationalCostLineItem[];
  actualRuns: ActualRunCostRecord[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
  auditTrail?: EntityAuditTrail;
}

export function getCostProfileLinkedEntities(
  profile: Pick<ActivityCostProfile, 'linkedEntities' | 'entityId' | 'entityType' | 'entityName'>
): CostProfileEntityRef[] {
  const source =
    profile.linkedEntities && profile.linkedEntities.length > 0
      ? profile.linkedEntities
      : profile.entityId
        ? [
            {
              entityId: profile.entityId,
              entityType: profile.entityType,
              entityName: profile.entityName
            }
          ]
        : [];
  const seen = new Set<string>();
  const deduped: CostProfileEntityRef[] = [];
  for (const ref of source) {
    if (!ref.entityId) continue;
    const key = `${ref.entityType}:${ref.entityId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(ref);
  }
  return deduped;
}

export function doesCostProfileMatchEntity(
  profile: Pick<ActivityCostProfile, 'linkedEntities' | 'entityId' | 'entityType' | 'entityName'>,
  entityId: string,
  entityType?: CostEntityType
): boolean {
  if (!entityId) return false;
  return getCostProfileLinkedEntities(profile).some(
    (ref) => ref.entityId === entityId && (!entityType || ref.entityType === entityType)
  );
}

export function getCostProfileEffectiveDate(
  profile: Pick<ActivityCostProfile, 'effectiveDate' | 'createdAt'>
): string {
  if (profile.effectiveDate && profile.effectiveDate.trim()) {
    return profile.effectiveDate.trim().slice(0, 10);
  }
  if (profile.createdAt && profile.createdAt.trim()) {
    return profile.createdAt.trim().slice(0, 10);
  }
  return '';
}

export function formatCostProfileDateRange(
  profile: Pick<ActivityCostProfile, 'effectiveDate' | 'effectiveEndDate' | 'createdAt'>
): string {
  const start = profile.effectiveDate?.trim().slice(0, 10) || '';
  const end = profile.effectiveEndDate?.trim().slice(0, 10) || '';
  if (start && end && end !== start) {
    return `من ${start} إلى ${end}`;
  }
  if (start) {
    return start;
  }
  if (profile.createdAt) {
    return profile.createdAt.slice(0, 10);
  }
  return 'بدون تاريخ';
}

export function getCostProfilesForEntity(
  profiles: ActivityCostProfile[],
  entityId: string,
  entityType?: CostEntityType
): ActivityCostProfile[] {
  return profiles
    .filter((p) => doesCostProfileMatchEntity(p, entityId, entityType))
    .sort((a, b) => {
      const dateA = getCostProfileEffectiveDate(a);
      const dateB = getCostProfileEffectiveDate(b);
      if (dateA !== dateB) return dateB.localeCompare(dateA);
      return (b.updatedAt || '').localeCompare(a.updatedAt || '');
    });
}

export function resolveCostProfileForEntityAndDate(
  profiles: ActivityCostProfile[],
  entityId: string,
  entityType?: CostEntityType,
  targetDate?: string
): ActivityCostProfile | undefined {
  const matched = getCostProfilesForEntity(profiles, entityId, entityType);
  if (matched.length === 0) return undefined;
  const cleanTarget = targetDate?.trim().slice(0, 10);
  if (!cleanTarget) return matched[0];

  const covering = matched.filter((p) => {
    const start = getCostProfileEffectiveDate(p);
    const end = p.effectiveEndDate?.trim().slice(0, 10) || '';
    if (!start) return false;
    if (end) return cleanTarget >= start && cleanTarget <= end;
    return cleanTarget >= start;
  });
  if (covering.length > 0) return covering[0];

  return matched[0];
}


export const COST_SCOPE_LABELS: Record<CostScope, string> = {
  internal: 'التكلفة التشغيلية الداخلية',
  external: 'التكلفة الخارجية وحصص الشركاء'
};

export const COST_CATEGORY_META: Record<
  CostCategory,
  { label: string; scope: CostScope; defaultUnitLabel: string; placeholder: string }
> = {
  crew: {
    label: 'طاقم العمل الداخلي',
    scope: 'internal',
    defaultUnitLabel: 'فرد / يوم',
    placeholder: 'مثال: ربان اليخت، بحار، مرشد داخلي...'
  },
  fuel: {
    label: 'المواد البترولية والوقود',
    scope: 'internal',
    defaultUnitLabel: 'لتر',
    placeholder: 'مثال: سولار محركات، بنزين، زيوت تشغيل...'
  },
  other: {
    label: 'مصروفات تشغيلية أخرى',
    scope: 'internal',
    defaultUnitLabel: 'تشغيلة',
    placeholder: 'مثال: رسوم مارينا، ثلج ومياه، تصاريح بيئية...'
  },
  transport: {
    label: 'رسوم النقل الخارجي / السائق',
    scope: 'external',
    defaultUnitLabel: 'مركبة / نقلة',
    placeholder: 'مثال: ليموزين خارجي، أتوبيس نقل سياحي...'
  },
  reps: {
    label: 'عمولات المندوبين والوسطاء',
    scope: 'external',
    defaultUnitLabel: 'مندوب / %',
    placeholder: 'مثال: عمولة مندوب مبيعات، سمسار فندق...'
  },
  external_crew: {
    label: 'معدات خارجية / طاقم متعاقد',
    scope: 'external',
    defaultUnitLabel: 'فرد / تشغيلة',
    placeholder: 'مثال: معدة مملوكة لشريك، مرشد حر، مصور...'
  }
};

export const COST_METHOD_LABELS: Record<CostCalculationMethod, string> = {
  fixed_per_run: 'ثابت للتشغيلة / الرحلة',
  per_person: 'لكل فرد / عميل',
  percent_of_price: 'نسبة % من السعر'
};

export const ECONOMICS_SEGMENT_LABELS: Record<EconomicsSegmentKey, string> = {
  egyptianB2C: 'عميل مصري (B2C)',
  foreignerB2C: 'عميل أجنبي (B2C)',
  egyptianB2B: 'شركات مصري (B2B)',
  foreignerB2B: 'شركات أجنبي (B2B)',
  privateGroup: 'حجز خاص كامل (VIP)'
};

export interface ProductEconomicsSummary {
  segment: EconomicsSegmentKey;
  paxCount: number;
  eurToEgpRate: number;
  baseUnitRevenueEGP: number;
  grossRevenueEGP: number;
  seasonalDiscountAppliedEGP: number;
  /** تضاف للعميل عند الدفع — لا تُخصم من سعر المشترك */
  customerServiceFeeEGP: number;
  customerTaxEGP: number;
  customerFinalTotalEGP: number;
  platformDeductionEGP: number;
  netOwnerRevenueEGP: number;
  internalFixedEGP: number;
  internalVariableEGP: number;
  internalPercentEGP: number;
  internalTotalEGP: number;
  externalFixedEGP: number;
  externalVariableEGP: number;
  externalPercentEGP: number;
  externalTotalEGP: number;
  delegateCommissionEGP: number;
  totalFixedEGP: number;
  totalVariablePerPaxEGP: number;
  totalCommissionPercent: number;
  totalCostEGP: number;
  costPerPersonEGP: number;
  netProfitEGP: number;
  profitMarginPercent: number;
  breakEvenPax: number | null;
  hasNegativeMarginPerPax: boolean;
  /** صافي الربح في الحجز المباشر (بدون عمولة المندوب) */
  directTotalCostEGP: number;
  directNetProfitEGP: number;
  directProfitMarginPercent: number;
  directBreakEvenPax: number | null;
  /** صافي الربح في الحجز عبر مندوب (شامل عمولة المندوب) */
  delegateNetProfitEGP: number;
  delegateProfitMarginPercent: number;
  delegateBreakEvenPax: number | null;
}

export function getEntitySegmentBaseRevenueEGP(
  entity: Activity,
  segment: EconomicsSegmentKey,
  paxCount: number,
  eurToEgpRate: number,
  options?: {
    adultsCount?: number;
    childrenCount?: number;
    infantsCount?: number;
    applyActiveSeasonalDiscount?: boolean;
  }
): {
  grossRevenueEGP: number;
  baseUnitRevenueEGP: number;
  isEUR: boolean;
  seasonalDiscountAppliedEGP: number;
} {
  const safePax = Math.max(1, paxCount);
  const rate = eurToEgpRate > 0 ? eurToEgpRate : 52;
  const pricing = entity.pricing;
  const hasExplicitCounts =
    options?.adultsCount !== undefined ||
    options?.childrenCount !== undefined ||
    options?.infantsCount !== undefined;
  const adults = hasExplicitCounts ? Math.max(0, options?.adultsCount ?? 0) : safePax;
  const children = hasExplicitCounts ? Math.max(0, options?.childrenCount ?? 0) : 0;
  const infants = hasExplicitCounts ? Math.max(0, options?.infantsCount ?? 0) : 0;
  const payingCount = Math.max(1, adults + children);

  let rawGrossEGP = 0;
  let isEUR = false;

  if (segment === 'egyptianB2C') {
    const t = pricing?.egyptianB2C;
    rawGrossEGP =
      adults * (t?.adultEGP || 0) +
      children * (t?.childEGP || 0) +
      infants * (t?.infantEGP || 0);
    isEUR = false;
  } else if (segment === 'foreignerB2C') {
    const t = pricing?.foreignerB2C;
    const totalEur =
      adults * (t?.adultEUR || 0) +
      children * (t?.childEUR || 0) +
      infants * (t?.infantEUR || 0);
    rawGrossEGP = totalEur * rate;
    isEUR = true;
  } else if (segment === 'egyptianB2B') {
    const t = pricing?.egyptianB2B;
    rawGrossEGP =
      adults * (t?.adultEGP || 0) +
      children * (t?.childEGP || 0) +
      infants * (t?.infantEGP || 0);
    isEUR = false;
  } else if (segment === 'foreignerB2B') {
    const t = pricing?.foreignerB2B;
    const totalEur =
      adults * (t?.adultEUR || 0) +
      children * (t?.childEUR || 0) +
      infants * (t?.infantEUR || 0);
    rawGrossEGP = totalEur * rate;
    isEUR = true;
  } else {
    // privateGroup
    const egpPriv = pricing?.egyptianB2C;
    const eurPriv = pricing?.foreignerB2C;
    if (egpPriv?.privateTotalEGP && egpPriv.privateTotalEGP > 0) {
      rawGrossEGP = egpPriv.privateTotalEGP;
      isEUR = false;
    } else if (egpPriv?.privatePerPersonEGP && egpPriv.privatePerPersonEGP > 0) {
      rawGrossEGP = egpPriv.privatePerPersonEGP * safePax;
      isEUR = false;
    } else if (eurPriv?.privateTotalEUR && eurPriv.privateTotalEUR > 0) {
      rawGrossEGP = eurPriv.privateTotalEUR * rate;
      isEUR = true;
    } else if (eurPriv?.privatePerPersonEUR && eurPriv.privatePerPersonEUR > 0) {
      rawGrossEGP = eurPriv.privatePerPersonEUR * rate * safePax;
      isEUR = true;
    }
  }

  let finalGrossEGP = rawGrossEGP;
  let seasonalDiscountAppliedEGP = 0;

  if (options?.applyActiveSeasonalDiscount && rawGrossEGP > 0) {
    const audience: 'egyptian' | 'foreigner' = isEUR ? 'foreigner' : 'egyptian';
    const activeDisc = findActiveSeasonalDiscount(
      entity.seasonalDiscounts,
      getTodayIsoDate(),
      audience
    );
    if (activeDisc) {
      if (isEUR) {
        const rawEur = rawGrossEGP / rate;
        const discountedEur = applySeasonalDiscountAmount(rawEur, activeDisc, 'EUR');
        finalGrossEGP = discountedEur * rate;
      } else {
        finalGrossEGP = applySeasonalDiscountAmount(rawGrossEGP, activeDisc, 'EGP');
      }
      seasonalDiscountAppliedEGP = Math.max(0, rawGrossEGP - finalGrossEGP);
    }
  }

  return {
    baseUnitRevenueEGP: finalGrossEGP / payingCount,
    grossRevenueEGP: finalGrossEGP,
    isEUR,
    seasonalDiscountAppliedEGP
  };
}

export function computeLineItemNativeCurrencyTotals(
  item: OperationalCostLineItem,
  paxCount: number,
  options?: {
    segment?: EconomicsSegmentKey;
    adultsCount?: number;
    childrenCount?: number;
    infantsCount?: number;
    isPrivate?: boolean;
  }
): CurrencyTotals {
  const totals = createEmptyCurrencyTotals();
  const safePax = Math.max(1, paxCount);
  const qty = item.quantity > 0 ? item.quantity : 1;

  if (item.pricingRule === 'external_equipment_tiered' && item.tieredRates) {
    const seg = options?.segment;
    const isForeigner =
      seg === 'foreignerB2C' ||
      seg === 'foreignerB2B' ||
      (!seg && item.currency === 'EUR');
    const audience: 'egyptian' | 'foreigner' = isForeigner ? 'foreigner' : 'egyptian';
    const hasExplicitCounts =
      options?.adultsCount !== undefined ||
      options?.childrenCount !== undefined ||
      options?.infantsCount !== undefined;
    const adults = hasExplicitCounts ? Math.max(0, options?.adultsCount ?? 0) : safePax;
    const children = hasExplicitCounts ? Math.max(0, options?.childrenCount ?? 0) : 0;
    const infants = hasExplicitCounts ? Math.max(0, options?.infantsCount ?? 0) : 0;
    const nativeFee = computeExternalEquipmentFee({
      tierOverride: item.tieredRates,
      audience,
      adultsCount: adults,
      childrenCount: children,
      infantsCount: infants,
      isPrivate: options?.isPrivate ?? seg === 'privateGroup'
    });
    addCurrencyAmount(totals, isForeigner ? 'EUR' : 'EGP', nativeFee * qty);
    return totals;
  }

  const unit = Math.max(0, item.unitAmount || 0);

  if (item.calculationMethod === 'fixed_per_run') {
    addCurrencyAmount(totals, item.currency, unit * qty);
    return totals;
  }

  if (item.calculationMethod === 'per_person') {
    if (item.perPersonBreakdown) {
      const bd = computePerPersonBreakdownNative(item.perPersonBreakdown);
      if (bd.totalQty > 0) {
        return bd.totalsByCurrency;
      }
      const seg = options?.segment;
      const isForeigner = seg === 'foreignerB2C' || seg === 'foreignerB2B';
      const hasExplicitBookingCounts =
        options?.adultsCount !== undefined ||
        options?.childrenCount !== undefined ||
        options?.infantsCount !== undefined;
      if (hasExplicitBookingCounts || seg) {
        const adults = hasExplicitBookingCounts ? Math.max(0, options?.adultsCount ?? 0) : safePax;
        const children = hasExplicitBookingCounts ? Math.max(0, options?.childrenCount ?? 0) : 0;
        const infants = hasExplicitBookingCounts ? Math.max(0, options?.infantsCount ?? 0) : 0;
        const tier = isForeigner
          ? item.perPersonBreakdown.foreigner
          : item.perPersonBreakdown.egyptian;
        const curr: CostCurrency = isForeigner
          ? item.perPersonBreakdown.foreignerCurrency ?? 'EUR'
          : item.perPersonBreakdown.egyptianCurrency ?? 'EGP';
        const derivedTotal =
          Math.max(0, tier.adultPrice || 0) * adults +
          Math.max(0, tier.childPrice || 0) * children +
          Math.max(0, tier.infantPrice || 0) * infants;
        if (derivedTotal > 0) {
          addCurrencyAmount(totals, curr, derivedTotal);
        }
      }
      return totals;
    }
    addCurrencyAmount(totals, item.currency, unit * qty * safePax);
    return totals;
  }

  return totals;
}

export function computeLineItemCostEGP(
  item: OperationalCostLineItem,
  paxCount: number,
  grossRevenueEGP: number,
  eurToEgpRate: number,
  options?: {
    segment?: EconomicsSegmentKey;
    adultsCount?: number;
    childrenCount?: number;
    infantsCount?: number;
    isPrivate?: boolean;
  }
): number {
  const safePax = Math.max(1, paxCount);
  const rate = eurToEgpRate > 0 ? eurToEgpRate : 52;
  const usdRate = 50;
  const qty = item.quantity > 0 ? item.quantity : 1;

  if (item.pricingRule === 'external_equipment_tiered' && item.tieredRates) {
    const seg = options?.segment;
    const isForeigner =
      seg === 'foreignerB2C' ||
      seg === 'foreignerB2B' ||
      (!seg && item.currency === 'EUR');
    const audience: 'egyptian' | 'foreigner' = isForeigner ? 'foreigner' : 'egyptian';
    const hasExplicitCounts =
      options?.adultsCount !== undefined ||
      options?.childrenCount !== undefined ||
      options?.infantsCount !== undefined;
    const adults = hasExplicitCounts ? Math.max(0, options?.adultsCount ?? 0) : safePax;
    const children = hasExplicitCounts ? Math.max(0, options?.childrenCount ?? 0) : 0;
    const infants = hasExplicitCounts ? Math.max(0, options?.infantsCount ?? 0) : 0;
    const nativeFee = computeExternalEquipmentFee({
      tierOverride: item.tieredRates,
      audience,
      adultsCount: adults,
      childrenCount: children,
      infantsCount: infants,
      isPrivate: options?.isPrivate ?? seg === 'privateGroup'
    });
    return nativeFee * qty * (isForeigner ? rate : 1);
  }

  const unit = Math.max(0, item.unitAmount || 0);
  const currencyFactor = item.currency === 'EUR' ? rate : item.currency === 'USD' ? usdRate : 1;

  if (item.calculationMethod === 'fixed_per_run') {
    return unit * qty * currencyFactor;
  }
  if (item.calculationMethod === 'per_person') {
    if (item.perPersonBreakdown) {
      const bd = computePerPersonBreakdownEGP(item.perPersonBreakdown, rate);
      if (bd.totalQty > 0) {
        return bd.totalEGP;
      }
      // Fallback for rate-only breakdown without explicit quantities when simulating a booking segment
      const seg = options?.segment;
      const isForeigner = seg === 'foreignerB2C' || seg === 'foreignerB2B';
      const hasExplicitBookingCounts =
        options?.adultsCount !== undefined ||
        options?.childrenCount !== undefined ||
        options?.infantsCount !== undefined;
      if (hasExplicitBookingCounts || seg) {
        const adults = hasExplicitBookingCounts ? Math.max(0, options?.adultsCount ?? 0) : safePax;
        const children = hasExplicitBookingCounts ? Math.max(0, options?.childrenCount ?? 0) : 0;
        const infants = hasExplicitBookingCounts ? Math.max(0, options?.infantsCount ?? 0) : 0;
        const tier = isForeigner
          ? item.perPersonBreakdown.foreigner
          : item.perPersonBreakdown.egyptian;
        const curr: CostCurrency = isForeigner
          ? item.perPersonBreakdown.foreignerCurrency ?? 'EUR'
          : item.perPersonBreakdown.egyptianCurrency ?? 'EGP';
        const factor = curr === 'EUR' ? rate : curr === 'USD' ? usdRate : 1;
        const derivedTotal =
          (Math.max(0, tier.adultPrice || 0) * adults +
            Math.max(0, tier.childPrice || 0) * children +
            Math.max(0, tier.infantPrice || 0) * infants) *
          factor;
        if (derivedTotal > 0) return derivedTotal;
      }
      return 0;
    }
    return unit * qty * safePax * currencyFactor;
  }
  // percent_of_price
  return (grossRevenueEGP * (unit * qty)) / 100;
}

export function computeProductEconomics(params: {
  entity: Activity | null;
  items: OperationalCostLineItem[];
  segment: EconomicsSegmentKey;
  paxCount: number;
  eurToEgpRate: number;
  platformPricingSettings?: PlatformPricingSettings;
  deductPlatformFees?: boolean;
  adultsCount?: number;
  childrenCount?: number;
  infantsCount?: number;
  applyActiveSeasonalDiscount?: boolean;
}): ProductEconomicsSummary {
  const {
    entity,
    items,
    segment,
    paxCount,
    eurToEgpRate,
    platformPricingSettings,
    deductPlatformFees = false,
    adultsCount,
    childrenCount,
    infantsCount,
    applyActiveSeasonalDiscount = false
  } = params;
  const hasExplicitCounts =
    adultsCount !== undefined || childrenCount !== undefined || infantsCount !== undefined;
  const safeAdults = hasExplicitCounts ? Math.max(0, adultsCount ?? 0) : Math.max(1, paxCount);
  const safeChildren = hasExplicitCounts ? Math.max(0, childrenCount ?? 0) : 0;
  const safeInfants = hasExplicitCounts ? Math.max(0, infantsCount ?? 0) : 0;
  const safePax = Math.max(1, hasExplicitCounts ? safeAdults + safeChildren : paxCount);
  const rate = eurToEgpRate > 0 ? eurToEgpRate : 52;

  const rev = entity
    ? getEntitySegmentBaseRevenueEGP(entity, segment, safePax, rate, {
        adultsCount: safeAdults,
        childrenCount: safeChildren,
        infantsCount: safeInfants,
        applyActiveSeasonalDiscount
      })
    : {
        grossRevenueEGP: 0,
        baseUnitRevenueEGP: 0,
        isEUR: false,
        seasonalDiscountAppliedEGP: 0
      };

  const grossRevenueEGP = rev.grossRevenueEGP;

  // Compute customer-added service fee & tax (read-only info for subscriber, added on top at checkout)
  let customerServiceFeeEGP = 0;
  let customerTaxEGP = 0;
  if (platformPricingSettings && grossRevenueEGP > 0) {
    const currencyCode: 'EGP' | 'EUR' = rev.isEUR ? 'EUR' : 'EGP';
    const baseTotalNative = rev.isEUR ? grossRevenueEGP / rate : grossRevenueEGP;
    const feeNative = computePlatformServiceFee(
      baseTotalNative,
      platformPricingSettings.serviceFee,
      currencyCode
    );
    const taxNative = computePlatformTax(baseTotalNative, platformPricingSettings.tax);
    const factor = rev.isEUR ? rate : 1;
    customerServiceFeeEGP = feeNative * factor;
    customerTaxEGP = taxNative * factor;
  }

  const customerFinalTotalEGP = grossRevenueEGP + customerServiceFeeEGP + customerTaxEGP;
  const platformDeductionEGP = deductPlatformFees ? customerServiceFeeEGP + customerTaxEGP : 0;
  const netOwnerRevenueEGP = Math.max(0, grossRevenueEGP - platformDeductionEGP);

  let internalFixedEGP = 0;
  let internalVariableEGP = 0;
  let internalPercentEGP = 0;
  let externalFixedEGP = 0;
  let externalVariableEGP = 0;
  let externalPercentEGP = 0;
  let delegateCommissionEGP = 0;
  let totalVariablePerPaxEGP = 0;
  let totalCommissionPercent = 0;
  let nonDelegateFixedEGP = 0;
  let nonDelegateVariablePerPaxEGP = 0;
  let nonDelegateCommissionPercent = 0;

  const lineOpts = {
    segment,
    adultsCount: safeAdults,
    childrenCount: safeChildren,
    infantsCount: safeInfants,
    isPrivate: segment === 'privateGroup'
  };

  items.forEach((item) => {
    const cost = computeLineItemCostEGP(item, safePax, grossRevenueEGP, rate, lineOpts);
    const qty = item.quantity > 0 ? item.quantity : 1;
    const unit = Math.max(0, item.unitAmount || 0);
    const currencyFactor = item.currency === 'EUR' ? rate : item.currency === 'USD' ? 50 : 1;
    const isDelegate = item.category === 'reps' || Boolean(item.delegateBookingOnly);

    if (isDelegate) {
      delegateCommissionEGP += cost;
    }

    if (item.pricingRule === 'external_equipment_tiered' && item.tieredRates) {
      if (segment === 'privateGroup') {
        externalFixedEGP += cost;
        if (!isDelegate) nonDelegateFixedEGP += cost;
      } else {
        externalVariableEGP += cost;
        const perPax = cost / safePax;
        totalVariablePerPaxEGP += perPax;
        if (!isDelegate) nonDelegateVariablePerPaxEGP += perPax;
      }
      return;
    }

    if (item.scope === 'internal') {
      if (item.calculationMethod === 'fixed_per_run') {
        internalFixedEGP += cost;
        if (!isDelegate) nonDelegateFixedEGP += cost;
      } else if (item.calculationMethod === 'per_person') {
        internalVariableEGP += cost;
        const bdQty = item.perPersonBreakdown
          ? computePerPersonBreakdownNative(item.perPersonBreakdown).totalQty
          : 0;
        const denom = bdQty > 0 ? bdQty : safePax;
        const perPax = item.perPersonBreakdown ? cost / Math.max(1, denom) : unit * qty * currencyFactor;
        totalVariablePerPaxEGP += perPax;
        if (!isDelegate) nonDelegateVariablePerPaxEGP += perPax;
      } else {
        internalPercentEGP += cost;
        totalCommissionPercent += unit * qty;
        if (!isDelegate) nonDelegateCommissionPercent += unit * qty;
      }
    } else {
      if (item.calculationMethod === 'fixed_per_run') {
        externalFixedEGP += cost;
        if (!isDelegate) nonDelegateFixedEGP += cost;
      } else if (item.calculationMethod === 'per_person') {
        externalVariableEGP += cost;
        const bdQty = item.perPersonBreakdown
          ? computePerPersonBreakdownNative(item.perPersonBreakdown).totalQty
          : 0;
        const denom = bdQty > 0 ? bdQty : safePax;
        const perPax = item.perPersonBreakdown ? cost / Math.max(1, denom) : unit * qty * currencyFactor;
        totalVariablePerPaxEGP += perPax;
        if (!isDelegate) nonDelegateVariablePerPaxEGP += perPax;
      } else {
        externalPercentEGP += cost;
        totalCommissionPercent += unit * qty;
        if (!isDelegate) nonDelegateCommissionPercent += unit * qty;
      }
    }
  });

  const internalTotalEGP = internalFixedEGP + internalVariableEGP + internalPercentEGP;
  const externalTotalEGP = externalFixedEGP + externalVariableEGP + externalPercentEGP;
  const totalFixedEGP = internalFixedEGP + externalFixedEGP;
  const totalCostEGP = internalTotalEGP + externalTotalEGP;
  const costPerPersonEGP = totalCostEGP / safePax;

  const delegateNetProfitEGP = netOwnerRevenueEGP - totalCostEGP;
  const delegateProfitMarginPercent =
    netOwnerRevenueEGP > 0 ? (delegateNetProfitEGP / netOwnerRevenueEGP) * 100 : 0;

  const directTotalCostEGP = Math.max(0, totalCostEGP - delegateCommissionEGP);
  const directNetProfitEGP = netOwnerRevenueEGP - directTotalCostEGP;
  const directProfitMarginPercent =
    netOwnerRevenueEGP > 0 ? (directNetProfitEGP / netOwnerRevenueEGP) * 100 : 0;

  // Primary netProfitEGP represents delegate-inclusive when there is no distinction, OR
  // wait: keep netProfitEGP = delegateNetProfitEGP for worst-case safety in alerts unless direct is checked
  const netProfitEGP = directNetProfitEGP;
  const profitMarginPercent = directProfitMarginPercent;

  const computeBreakEven = (
    fixedAmt: number,
    variablePerPaxAmt: number,
    commissionPct: number,
    totalCostForPrivate: number
  ): { pax: number | null; negativeMargin: boolean } => {
    if (
      segment === 'privateGroup' &&
      entity?.pricing?.egyptianB2C?.privatePricingType !== 'per_person_min'
    ) {
      return {
        pax: netOwnerRevenueEGP >= totalCostForPrivate ? 1 : null,
        negativeMargin: false
      };
    }
    const effectiveRevenuePerPax = netOwnerRevenueEGP / safePax;
    const commissionPerPax = (rev.baseUnitRevenueEGP * commissionPct) / 100;
    const contributionPerPax = effectiveRevenuePerPax - variablePerPaxAmt - commissionPerPax;

    if (effectiveRevenuePerPax > 0 && contributionPerPax <= 0) {
      return { pax: null, negativeMargin: true };
    }
    if (fixedAmt === 0 && contributionPerPax > 0) {
      return { pax: 1, negativeMargin: false };
    }
    if (contributionPerPax > 0) {
      return { pax: Math.ceil(fixedAmt / contributionPerPax), negativeMargin: false };
    }
    return { pax: null, negativeMargin: false };
  };

  const directBE = computeBreakEven(
    nonDelegateFixedEGP,
    nonDelegateVariablePerPaxEGP,
    nonDelegateCommissionPercent,
    directTotalCostEGP
  );
  const delegateBE = computeBreakEven(
    totalFixedEGP,
    totalVariablePerPaxEGP,
    totalCommissionPercent,
    totalCostEGP
  );

  return {
    segment,
    paxCount: safePax,
    eurToEgpRate: rate,
    baseUnitRevenueEGP: rev.baseUnitRevenueEGP,
    grossRevenueEGP,
    seasonalDiscountAppliedEGP: rev.seasonalDiscountAppliedEGP,
    customerServiceFeeEGP,
    customerTaxEGP,
    customerFinalTotalEGP,
    platformDeductionEGP,
    netOwnerRevenueEGP,
    internalFixedEGP,
    internalVariableEGP,
    internalPercentEGP,
    internalTotalEGP,
    externalFixedEGP,
    externalVariableEGP,
    externalPercentEGP,
    externalTotalEGP,
    delegateCommissionEGP,
    totalFixedEGP,
    totalVariablePerPaxEGP,
    totalCommissionPercent,
    totalCostEGP,
    costPerPersonEGP,
    netProfitEGP,
    profitMarginPercent,
    breakEvenPax: directBE.pax,
    hasNegativeMarginPerPax: directBE.negativeMargin || delegateBE.negativeMargin,
    directTotalCostEGP,
    directNetProfitEGP,
    directProfitMarginPercent,
    directBreakEvenPax: directBE.pax,
    delegateNetProfitEGP,
    delegateProfitMarginPercent,
    delegateBreakEvenPax: delegateBE.pax
  };
}

