import type {
  CustomerAudiencePricing,
  ExternalOwnerProfitMargin
} from '../types/activity';

function roundMoney2(val: number): number {
  return Math.round((Number(val) || 0) * 100) / 100;
}

export interface ExternalOwnerProfitBreakdown {
  sellEGP: number;
  sellEUR: number;
  profitType: 'percentage' | 'fixed_amount';
  profitEGP: number;
  profitEUR: number;
  ownerNetEGP: number;
  ownerNetEUR: number;
  hasValidMargin: boolean;
}

export function resolveSellingRates(pricing?: CustomerAudiencePricing): {
  sellEGP: number;
  sellEUR: number;
} {
  if (!pricing) return { sellEGP: 0, sellEUR: 0 };
  const sellEGP =
    (pricing.egyptianB2C?.adultEGP || 0) > 0
      ? Number(pricing.egyptianB2C.adultEGP)
      : (pricing.egyptianB2C?.privateTotalEGP || 0) > 0
        ? Number(pricing.egyptianB2C.privateTotalEGP)
        : (pricing.egyptianB2C?.privatePerPersonEGP || 0) > 0
          ? Number(pricing.egyptianB2C.privatePerPersonEGP)
          : 0;

  const sellEUR =
    (pricing.foreignerB2C?.adultEUR || 0) > 0
      ? Number(pricing.foreignerB2C.adultEUR)
      : (pricing.foreignerB2C?.privateTotalEUR || 0) > 0
        ? Number(pricing.foreignerB2C.privateTotalEUR)
        : 0;

  return {
    sellEGP: Math.max(0, roundMoney2(sellEGP)),
    sellEUR: Math.max(0, roundMoney2(sellEUR))
  };
}

export function computeExternalOwnerProfitBreakdown(
  pricing?: CustomerAudiencePricing,
  margin?: ExternalOwnerProfitMargin | null
): ExternalOwnerProfitBreakdown {
  const { sellEGP, sellEUR } = resolveSellingRates(pricing);
  const profitType: 'percentage' | 'fixed_amount' =
    margin?.profitType === 'fixed_amount' ? 'fixed_amount' : 'percentage';

  if (!margin) {
    return {
      sellEGP,
      sellEUR,
      profitType,
      profitEGP: 0,
      profitEUR: 0,
      ownerNetEGP: sellEGP,
      ownerNetEUR: sellEUR,
      hasValidMargin: false
    };
  }

  let profitEGP = 0;
  let profitEUR = 0;

  if (profitType === 'percentage') {
    const pctEGP = Math.max(0, Math.min(100, Number(margin.profitValueEGP) || 0));
    const pctEUR = Math.max(
      0,
      Math.min(100, Number(margin.profitValueEUR ?? margin.profitValueEGP) || 0)
    );
    profitEGP = sellEGP > 0 ? roundMoney2((sellEGP * pctEGP) / 100) : 0;
    profitEUR = sellEUR > 0 ? roundMoney2((sellEUR * pctEUR) / 100) : 0;
  } else {
    const rawEGP = Math.max(0, Number(margin.profitValueEGP) || 0);
    const rawEUR = Math.max(0, Number(margin.profitValueEUR) || 0);
    profitEGP = sellEGP > 0 ? roundMoney2(Math.min(sellEGP, rawEGP)) : roundMoney2(rawEGP);
    profitEUR = sellEUR > 0 ? roundMoney2(Math.min(sellEUR, rawEUR)) : roundMoney2(rawEUR);
  }

  const ownerNetEGP = sellEGP > 0 ? roundMoney2(Math.max(0, sellEGP - profitEGP)) : 0;
  const ownerNetEUR = sellEUR > 0 ? roundMoney2(Math.max(0, sellEUR - profitEUR)) : 0;

  const hasValidMargin =
    profitType === 'percentage'
      ? (Number(margin.profitValueEGP) || 0) > 0 || (Number(margin.profitValueEUR) || 0) > 0
      : (sellEGP > 0 ? (Number(margin.profitValueEGP) || 0) > 0 : true) &&
        (sellEUR > 0 ? (Number(margin.profitValueEUR) || 0) > 0 : true) &&
        ((Number(margin.profitValueEGP) || 0) > 0 || (Number(margin.profitValueEUR) || 0) > 0);

  return {
    sellEGP,
    sellEUR,
    profitType,
    profitEGP,
    profitEUR,
    ownerNetEGP,
    ownerNetEUR,
    hasValidMargin
  };
}

export const PROFIT_MARGIN_VALIDATION_TAG = 'هامش الربح المباشر';

export function validateExternalOwnerProfitMargin(
  pricing: CustomerAudiencePricing | undefined,
  margin: ExternalOwnerProfitMargin | undefined,
  entityDefiniteNoun: string
): string | null {
  const { sellEGP, sellEUR } = resolveSellingRates(pricing);

  if (!margin) {
    return `عند اختيار مالك خارجي غير صاحب الحساب لـ${entityDefiniteNoun}، يجب تحديد ${PROFIT_MARGIN_VALIDATION_TAG} (نسبة % أو مبلغ ثابت أكبر من 0).`;
  }

  if (margin.profitType === 'percentage') {
    const pctEGP = Number(margin.profitValueEGP) || 0;
    const pctEUR = Number(margin.profitValueEUR ?? margin.profitValueEGP) || 0;
    if (pctEGP <= 0 && pctEUR <= 0) {
      return `يجب إدخال نسبة ${PROFIT_MARGIN_VALIDATION_TAG} أكبر من 0% لأن مالك ${entityDefiniteNoun} شخص آخر.`;
    }
    if (pctEGP > 100 || pctEUR > 100) {
      return `نسبة ${PROFIT_MARGIN_VALIDATION_TAG} لا يمكن أن تتجاوز 100%.`;
    }
    return null;
  }

  const valEGP = Number(margin.profitValueEGP) || 0;
  const valEUR = Number(margin.profitValueEUR) || 0;

  if (valEGP <= 0 && valEUR <= 0) {
    return `يجب إدخال قيمة ${PROFIT_MARGIN_VALIDATION_TAG} (أكبر من 0) لأن مالك ${entityDefiniteNoun} شخص آخر.`;
  }
  if (sellEGP > 0 && valEGP <= 0) {
    return `يرجى تحديد ${PROFIT_MARGIN_VALIDATION_TAG} للمصريين (ج.م) أكبر من 0 بما أن السعر بالجنيه المصري مفعّل.`;
  }
  if (sellEUR > 0 && valEUR <= 0) {
    return `يرجى تحديد ${PROFIT_MARGIN_VALIDATION_TAG} للأجانب (€) أكبر من 0 بما أن السعر باليورو مفعّل.`;
  }
  if (sellEGP > 0 && valEGP >= sellEGP) {
    return `قيمة ${PROFIT_MARGIN_VALIDATION_TAG} للمصريين (${valEGP} ج.م) يجب أن تكون أقل من سعر البيع (${sellEGP} ج.م) حتى يتبقى صافي للمالك.`;
  }
  if (sellEUR > 0 && valEUR >= sellEUR) {
    return `قيمة ${PROFIT_MARGIN_VALIDATION_TAG} للأجانب (€${valEUR}) يجب أن تكون أقل من سعر البيع (€${sellEUR}) حتى يتبقى صافي للمالك.`;
  }

  return null;
}

export function formatExternalProfitMarginLabel(margin?: ExternalOwnerProfitMargin | null): string {
  if (!margin) return 'غير محدد';
  if (margin.profitType === 'percentage') {
    const pct = Number(margin.profitValueEGP || margin.profitValueEUR || 0);
    return `${pct}%`;
  }
  const parts: string[] = [];
  if ((margin.profitValueEGP || 0) > 0) parts.push(`${margin.profitValueEGP} ج.م`);
  if ((margin.profitValueEUR || 0) > 0) parts.push(`€${margin.profitValueEUR}`);
  return parts.length > 0 ? parts.join(' · ') : '0';
}
