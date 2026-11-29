import type { Activity, ActivitySelectedPricingProperty, PricingPropertyCategory } from '../types/activity';

export interface ResolvedActivityAgeTiers {
  adultAge: string;
  childAge: string;
  infantAge: string;
  adultProp?: ActivitySelectedPricingProperty;
  childProp?: ActivitySelectedPricingProperty;
  infantProp?: ActivitySelectedPricingProperty;
  extraProperties: ActivitySelectedPricingProperty[];
}

export function formatPricingPropertyAgeRange(
  prop: Pick<ActivitySelectedPricingProperty, 'ageMin' | 'ageMax' | 'displayLabel' | 'category'> | undefined | null
): string {
  if (!prop) return '';
  const hasMin = typeof prop.ageMin === 'number' && !Number.isNaN(prop.ageMin);
  const hasMax = typeof prop.ageMax === 'number' && !Number.isNaN(prop.ageMax);

  if (hasMin && hasMax) {
    if (prop.ageMin === 0 && prop.ageMax! > 0) {
      return `أقل من ${prop.ageMax} سنة`;
    }
    return `من ${prop.ageMin} إلى ${prop.ageMax} سنة`;
  }
  if (hasMin && !hasMax) {
    return `${prop.ageMin} سنة فأكثر`;
  }
  if (!hasMin && hasMax) {
    return `أقل من ${prop.ageMax} سنة`;
  }
  if (prop.displayLabel && prop.displayLabel.trim()) {
    return prop.displayLabel.trim();
  }
  return '';
}

export function resolveActivityAgeTiers(activity: Activity): ResolvedActivityAgeTiers {
  const props = Array.isArray(activity.selectedPricingProperties)
    ? activity.selectedPricingProperties
    : [];

  const findProp = (cat: PricingPropertyCategory) => props.find((p) => p.category === cat);

  const adultProp = findProp('adult');
  const childProp = findProp('child');
  const infantProp = findProp('infant');

  const ageRule = activity.dynamicPricing?.activeRules?.find(
    (r) => r.rule_type === 'age_tiers' && r.is_active
  );

  const ageRuleChildMax = ageRule?.config?.childMaxAge;
  const ageRuleInfantMax = ageRule?.config?.infantMaxAge;
  const ageRuleAdultMin = ageRule?.config?.adultMinAge;

  const propAdultText = formatPricingPropertyAgeRange(adultProp);
  const propChildText = formatPricingPropertyAgeRange(childProp);
  const propInfantText = formatPricingPropertyAgeRange(infantProp);

  const adultAge =
    propAdultText ||
    (typeof ageRuleAdultMin === 'number' && ageRuleAdultMin > 0
      ? `${ageRuleAdultMin} سنة فأكثر`
      : '') ||
    activity.ageRanges?.adult?.trim() ||
    '12 سنة فأكثر';

  const childAge =
    propChildText ||
    (typeof ageRuleChildMax === 'number' && ageRuleChildMax > 0
      ? `أقل من ${ageRuleChildMax} سنة`
      : '') ||
    activity.ageRanges?.child?.trim() ||
    '2 – 11 سنة';

  const infantAge =
    propInfantText ||
    (typeof ageRuleInfantMax === 'number' && ageRuleInfantMax > 0
      ? `أقل من ${ageRuleInfantMax} سنة`
      : '') ||
    activity.ageRanges?.infant?.trim() ||
    'أقل من سنتين';

  const extraProperties = props.filter(
    (p) => p.category !== 'adult' && p.category !== 'child' && p.category !== 'infant'
  );

  return {
    adultAge,
    childAge,
    infantAge,
    adultProp,
    childProp,
    infantProp,
    extraProperties
  };
}

export interface ActivityInclusionsChecklist {
  includedItems: string[];
  excludedItems: string[];
  safetyItems: string[];
}

export function buildActivityInclusionsChecklist(activity: Activity): ActivityInclusionsChecklist {
  const inc = activity.inclusions;
  const safety = activity.safetyRules;

  const includedItems: string[] = [];
  if (inc?.meals?.length) {
    inc.meals.forEach((m) => m?.trim() && includedItems.push(`الوجبات: ${m.trim()}`));
  }
  if (inc?.drinks?.length) {
    inc.drinks.forEach((d) => d?.trim() && includedItems.push(`المشروبات: ${d.trim()}`));
  }
  if (inc?.equipmentProvided?.length) {
    inc.equipmentProvided.forEach((eq) => eq?.trim() && includedItems.push(`المعدات المشمولة: ${eq.trim()}`));
  }
  if (inc?.guideLanguage?.length) {
    includedItems.push(`لغة الإرشاد السياحي: ${inc.guideLanguage.join('، ')}`);
  }

  const excludedItems: string[] = (inc?.notIncluded || [])
    .map((item) => item?.trim())
    .filter((item): item is string => Boolean(item));

  const safetyItems: string[] = [];
  if (safety) {
    if (typeof safety.minAge === 'number' && safety.minAge > 0) {
      safetyItems.push(`الحد الأدنى للعمر المسموح: ${safety.minAge} سنة فأكثر`);
    }
    if (safety.hasGuideSupervisor) {
      safetyItems.push('وجود مرشد ومشرف سلامة معتمد طوال النشاط');
    }
    if (safety.insuranceCoverage?.trim()) {
      safetyItems.push(`التغطية التأمينية: ${safety.insuranceCoverage.trim()}`);
    }
    if (safety.attireGearNotes?.trim()) {
      safetyItems.push(`الزي والمستلزمات المطلوبة: ${safety.attireGearNotes.trim()}`);
    }
    if (safety.safetyInstructions?.trim()) {
      safetyItems.push(`تعليمات السلامة: ${safety.safetyInstructions.trim()}`);
    }
    if (safety.clientPrerequisites?.length) {
      safety.clientPrerequisites.forEach((p) => {
        if (p?.trim()) safetyItems.push(p.trim());
      });
    }
    if (safety.additionalNotes?.trim()) {
      safetyItems.push(safety.additionalNotes.trim());
    }
  }

  return {
    includedItems,
    excludedItems,
    safetyItems
  };
}

export function formatDateDDMMYYYY(isoDate?: string): string {
  if (!isoDate) return '';
  const clean = isoDate.trim();
  const isoMatch = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    return `${isoMatch[3]}-${isoMatch[2]}-${isoMatch[1]}`;
  }
  return clean;
}

export function getBookingAvailabilityEntryKey(entry: {
  date: string;
  endDate?: string;
}): string {
  return entry.endDate && entry.endDate !== entry.date
    ? `${entry.date}__${entry.endDate}`
    : entry.date;
}

export function formatAvailabilitySlotDisplay(
  entry: { date: string; endDate?: string },
  langOrIsEn: string | boolean = false
): string {
  const startStr = formatDateDDMMYYYY(entry.date);
  if (entry.endDate && entry.endDate !== entry.date) {
    const endStr = formatDateDDMMYYYY(entry.endDate);
    if (langOrIsEn === 'de') return `${startStr} bis ${endStr}`;
    if (langOrIsEn === 'ru') return `с ${startStr} по ${endStr}`;
    if (langOrIsEn === false || langOrIsEn === 'ar') return `من ${startStr} إلى ${endStr}`;
    return `${startStr} to ${endStr}`;
  }
  return startStr;
}

export function findMatchingAvailabilitySlot<T extends { date: string; endDate?: string }>(
  slots: T[] | undefined,
  dateIso: string
): T | undefined {
  if (!slots || slots.length === 0 || !dateIso) return undefined;
  const exact = slots.find((s) => s.date === dateIso);
  if (exact) return exact;
  return slots.find((s) => s.endDate && dateIso >= s.date && dateIso <= s.endDate);
}

export function extractYouTubeVideoId(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id || null;
    }
    if (host.includes('youtube.com') || host.includes('youtube-nocookie.com')) {
      const vParam = parsed.searchParams.get('v');
      if (vParam) return vParam;
      const parts = parsed.pathname.split('/').filter(Boolean);
      const markerIdx = parts.findIndex((p) =>
        ['embed', 'shorts', 'live', 'v'].includes(p.toLowerCase())
      );
      if (markerIdx !== -1 && parts[markerIdx + 1]) {
        return parts[markerIdx + 1];
      }
    }
  } catch {
    // Fallback regex parsing
  }

  const regexMatch = trimmed.match(
    /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?.*v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{6,15})/i
  );
  return regexMatch ? regexMatch[1] : null;
}

export function extractYouTubeEmbedUrl(rawUrl?: string): string | null {
  const id = extractYouTubeVideoId(rawUrl);
  return id ? `https://www.youtube.com/embed/${id}?rel=0` : null;
}

export function extractYouTubeThumbnailUrl(rawUrl?: string): string | null {
  const id = extractYouTubeVideoId(rawUrl);
  return id ? `https://img.youtube.com/vi/${id}/mqdefault.jpg` : null;
}

