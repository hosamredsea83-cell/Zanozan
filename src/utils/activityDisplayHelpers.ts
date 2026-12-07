import type { Activity, ActivitySelectedPricingProperty, PricingPropertyCategory } from '../types/activity';
import type { ActivityTranslationRecord } from '../types/translations';

export interface ResolvedActivityAgeTiers {
  adultAge: string;
  childAge: string;
  infantAge: string;
  adultProp?: ActivitySelectedPricingProperty;
  childProp?: ActivitySelectedPricingProperty;
  infantProp?: ActivitySelectedPricingProperty;
  extraProperties: ActivitySelectedPricingProperty[];
}

function formatAgeTextByLang(
  lang: string,
  kind: 'under' | 'range' | 'plus',
  minVal?: number,
  maxVal?: number
): string {
  if (kind === 'under' && typeof maxVal === 'number') {
    if (lang === 'en') return `Under ${maxVal} yrs`;
    if (lang === 'de') return `Unter ${maxVal} J.`;
    if (lang === 'ru') return `До ${maxVal} лет`;
    return `أقل من ${maxVal} سنة`;
  }
  if (kind === 'range' && typeof minVal === 'number' && typeof maxVal === 'number') {
    if (lang === 'en') return `${minVal}–${maxVal} yrs`;
    if (lang === 'de') return `${minVal}–${maxVal} J.`;
    if (lang === 'ru') return `${minVal}–${maxVal} лет`;
    return `من ${minVal} إلى ${maxVal} سنة`;
  }
  if (kind === 'plus' && typeof minVal === 'number') {
    if (lang === 'en') return `${minVal}+ yrs`;
    if (lang === 'de') return `Ab ${minVal} J.`;
    if (lang === 'ru') return `От ${minVal} лет`;
    return `${minVal} سنة فأكثر`;
  }
  return '';
}

export function formatPricingPropertyAgeRange(
  prop: Pick<ActivitySelectedPricingProperty, 'ageMin' | 'ageMax' | 'displayLabel' | 'category'> | undefined | null,
  lang: string = 'ar'
): string {
  if (!prop) return '';
  const hasMin = typeof prop.ageMin === 'number' && !Number.isNaN(prop.ageMin);
  const hasMax = typeof prop.ageMax === 'number' && !Number.isNaN(prop.ageMax);

  if (hasMin && hasMax) {
    if (prop.ageMin === 0 && prop.ageMax! > 0) {
      return formatAgeTextByLang(lang, 'under', undefined, prop.ageMax);
    }
    return formatAgeTextByLang(lang, 'range', prop.ageMin, prop.ageMax);
  }
  if (hasMin && !hasMax) {
    return formatAgeTextByLang(lang, 'plus', prop.ageMin);
  }
  if (!hasMin && hasMax) {
    return formatAgeTextByLang(lang, 'under', undefined, prop.ageMax);
  }
  if (prop.displayLabel && prop.displayLabel.trim()) {
    return prop.displayLabel.trim();
  }
  return '';
}

export function resolveActivityAgeTiers(
  activity: Activity,
  lang: string = 'ar',
  translationRow?: ActivityTranslationRecord | null,
  enFallbackRow?: ActivityTranslationRecord | null
): ResolvedActivityAgeTiers {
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

  const propAdultText = formatPricingPropertyAgeRange(adultProp, lang);
  const propChildText = formatPricingPropertyAgeRange(childProp, lang);
  const propInfantText = formatPricingPropertyAgeRange(infantProp, lang);

  const translatedAges =
    lang && lang !== 'ar'
      ? translationRow?.translatedFields?.ageRanges ||
        (lang !== 'en' ? enFallbackRow?.translatedFields?.ageRanges : undefined)
      : undefined;

  const defaultAdult =
    lang === 'en'
      ? '12+ yrs'
      : lang === 'de'
        ? 'Ab 12 J.'
        : lang === 'ru'
          ? 'От 12 лет'
          : '12 سنة فأكثر';
  const defaultChild =
    lang === 'en'
      ? '2 – 11 yrs'
      : lang === 'de'
        ? '2 – 11 J.'
        : lang === 'ru'
          ? '2 – 11 лет'
          : '2 – 11 سنة';
  const defaultInfant =
    lang === 'en'
      ? 'Under 2 yrs'
      : lang === 'de'
        ? 'Unter 2 J.'
        : lang === 'ru'
          ? 'До 2 лет'
          : 'أقل من سنتين';

  const adultAge =
    propAdultText ||
    (typeof ageRuleAdultMin === 'number' && ageRuleAdultMin > 0
      ? formatAgeTextByLang(lang, 'plus', ageRuleAdultMin)
      : '') ||
    translatedAges?.adult?.trim() ||
    activity.ageRanges?.adult?.trim() ||
    defaultAdult;

  const childAge =
    propChildText ||
    (typeof ageRuleChildMax === 'number' && ageRuleChildMax > 0
      ? formatAgeTextByLang(lang, 'under', undefined, ageRuleChildMax)
      : '') ||
    translatedAges?.child?.trim() ||
    activity.ageRanges?.child?.trim() ||
    defaultChild;

  const infantAge =
    propInfantText ||
    (typeof ageRuleInfantMax === 'number' && ageRuleInfantMax > 0
      ? formatAgeTextByLang(lang, 'under', undefined, ageRuleInfantMax)
      : '') ||
    translatedAges?.infant?.trim() ||
    activity.ageRanges?.infant?.trim() ||
    defaultInfant;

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

function pickChecklistLabel(
  lang: string,
  ar: string,
  en: string,
  de: string,
  ru: string
): string {
  if (lang === 'en') return en;
  if (lang === 'de') return de;
  if (lang === 'ru') return ru;
  return ar;
}

export function buildActivityInclusionsChecklist(
  activity: Activity,
  lang: string = 'ar',
  translationRow?: ActivityTranslationRecord | null,
  enFallbackRow?: ActivityTranslationRecord | null
): ActivityInclusionsChecklist {
  const inc = activity.inclusions;
  const safety = activity.safetyRules;

  const useTranslated = Boolean(lang && lang !== 'ar');
  const trInc = useTranslated
    ? translationRow?.translatedFields?.inclusions ||
      (lang !== 'en' ? enFallbackRow?.translatedFields?.inclusions : undefined)
    : undefined;
  const trSafety = useTranslated
    ? translationRow?.translatedFields?.safetyRules ||
      (lang !== 'en' ? enFallbackRow?.translatedFields?.safetyRules : undefined)
    : undefined;

  const mealsList = trInc?.meals?.length ? trInc.meals : inc?.meals || [];
  const drinksList = trInc?.drinks?.length ? trInc.drinks : inc?.drinks || [];
  const equipList = trInc?.equipmentProvided?.length
    ? trInc.equipmentProvided
    : inc?.equipmentProvided || [];
  const notIncludedList = trInc?.notIncluded?.length
    ? trInc.notIncluded
    : inc?.notIncluded || [];

  const mealsPrefix = pickChecklistLabel(lang, 'الوجبات', 'Meals', 'Mahlzeiten', 'Питание');
  const drinksPrefix = pickChecklistLabel(lang, 'المشروبات', 'Drinks', 'Getränke', 'Напитки');
  const equipPrefix = pickChecklistLabel(
    lang,
    'المعدات المشمولة',
    'Included Gear',
    'Inklusive Ausrüstung',
    'Включенное снаряжение'
  );
  const guideLangPrefix = pickChecklistLabel(
    lang,
    'لغة الإرشاد السياحي',
    'Guide Language',
    'Sprache der Führung',
    'Язык гида'
  );

  const includedItems: string[] = [];
  if (mealsList.length) {
    mealsList.forEach((m) => m?.trim() && includedItems.push(`${mealsPrefix}: ${m.trim()}`));
  }
  if (drinksList.length) {
    drinksList.forEach((d) => d?.trim() && includedItems.push(`${drinksPrefix}: ${d.trim()}`));
  }
  if (equipList.length) {
    equipList.forEach((eq) => eq?.trim() && includedItems.push(`${equipPrefix}: ${eq.trim()}`));
  }
  if (inc?.guideLanguage?.length) {
    includedItems.push(`${guideLangPrefix}: ${inc.guideLanguage.join(', ')}`);
  }

  const excludedItems: string[] = notIncludedList
    .map((item) => item?.trim())
    .filter((item): item is string => Boolean(item));

  const safetyItems: string[] = [];
  if (safety) {
    if (typeof safety.minAge === 'number' && safety.minAge > 0) {
      safetyItems.push(
        pickChecklistLabel(
          lang,
          `الحد الأدنى للعمر المسموح: ${safety.minAge} سنة فأكثر`,
          `Minimum age: ${safety.minAge}+ years`,
          `Mindestalter: ab ${safety.minAge} Jahren`,
          `Минимальный возраст: от ${safety.minAge} лет`
        )
      );
    }
    if (safety.hasGuideSupervisor) {
      safetyItems.push(
        pickChecklistLabel(
          lang,
          'وجود مرشد ومشرف سلامة معتمد طوال النشاط',
          'Certified guide & safety supervisor throughout the activity',
          'Zertifizierter Guide & Sicherheitsbetreuer während der gesamten Aktivität',
          'Сертифицированный гид и инструктор по безопасности на протяжении всей программы'
        )
      );
    }
    const insCov = (trSafety?.insuranceCoverage || safety.insuranceCoverage || '').trim();
    if (insCov) {
      const insPrefix = pickChecklistLabel(
        lang,
        'التغطية التأمينية',
        'Insurance coverage',
        'Versicherungsschutz',
        'Страховое покрытие'
      );
      safetyItems.push(`${insPrefix}: ${insCov}`);
    }
    const attire = (trSafety?.attireGearNotes || safety.attireGearNotes || '').trim();
    if (attire) {
      const attirePrefix = pickChecklistLabel(
        lang,
        'الزي والمستلزمات المطلوبة',
        'Required attire & gear',
        'Erforderliche Kleidung & Ausrüstung',
        'Необходимая одежда и снаряжение'
      );
      safetyItems.push(`${attirePrefix}: ${attire}`);
    }
    const inst = (trSafety?.safetyInstructions || safety.safetyInstructions || '').trim();
    if (inst) {
      const instPrefix = pickChecklistLabel(
        lang,
        'تعليمات السلامة',
        'Safety instructions',
        'Sicherheitshinweise',
        'Инструкции по безопасности'
      );
      safetyItems.push(`${instPrefix}: ${inst}`);
    }
    const prereqs = trSafety?.clientPrerequisites?.length
      ? trSafety.clientPrerequisites
      : safety.clientPrerequisites || [];
    if (prereqs.length) {
      prereqs.forEach((p) => {
        if (p?.trim()) safetyItems.push(p.trim());
      });
    }
    const extraNotes = (trSafety?.additionalNotes || safety.additionalNotes || '').trim();
    if (extraNotes) {
      safetyItems.push(extraNotes);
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

