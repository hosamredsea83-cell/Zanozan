import type { Activity } from '../types/activity';
import type {
  ActivityTranslationRecord,
  TranslatedActivityFields,
  TranslatedLanguageCode,
  TranslationEntityType
} from '../types/translations';

import { isEgyptianNationality } from './customerEligibility';

export type CustomerLanguageCode = 'ar' | 'en' | 'de' | 'ru';

export interface CustomerLanguageOption {
  code: CustomerLanguageCode;
  labelAr: string;
  labelEn: string;
  labelDe: string;
  labelRu: string;
  nativeLabel: string;
  dir: 'rtl' | 'ltr';
}

export const ARABIC_CUSTOMER_LANGUAGE_OPTION: CustomerLanguageOption = {
  code: 'ar',
  labelAr: 'العربية (افتراضي للمصري)',
  labelEn: 'Arabic',
  labelDe: 'Arabisch',
  labelRu: 'Арабский',
  nativeLabel: 'العربية',
  dir: 'rtl'
};

export const CUSTOMER_LANGUAGE_OPTIONS: CustomerLanguageOption[] = [
  {
    code: 'en',
    labelAr: 'الإنجليزي (English)',
    labelEn: 'English',
    labelDe: 'Englisch',
    labelRu: 'Английский',
    nativeLabel: 'English',
    dir: 'ltr'
  },
  {
    code: 'de',
    labelAr: 'الألماني (Deutsch)',
    labelEn: 'German',
    labelDe: 'Deutsch',
    labelRu: 'Немецкий',
    nativeLabel: 'Deutsch',
    dir: 'ltr'
  },
  {
    code: 'ru',
    labelAr: 'الروسي (Русский)',
    labelEn: 'Russian',
    labelDe: 'Russisch',
    labelRu: 'Русский',
    nativeLabel: 'Русский',
    dir: 'ltr'
  }
];

export const ALL_CUSTOMER_LANGUAGE_OPTIONS: CustomerLanguageOption[] = [
  ARABIC_CUSTOMER_LANGUAGE_OPTION,
  ...CUSTOMER_LANGUAGE_OPTIONS
];

export function normalizeCustomerLanguage(
  lang?: string | null,
  nationality?: string | null
): CustomerLanguageCode {
  const clean = (lang || '').trim().toLowerCase();
  if (
    clean === 'ar' ||
    clean === 'arabic' ||
    clean === 'عربي' ||
    clean === 'العربي' ||
    clean === 'العربية'
  ) {
    return 'ar';
  }
  if (
    clean === 'de' ||
    clean === 'german' ||
    clean === 'ألماني' ||
    clean === 'الالمانية' ||
    clean === 'الألمانية'
  ) {
    return 'de';
  }
  if (
    clean === 'ru' ||
    clean === 'russian' ||
    clean === 'روسي' ||
    clean === 'الروسية'
  ) {
    return 'ru';
  }
  if (
    clean === 'en' ||
    clean === 'english' ||
    clean === 'إنجليزي' ||
    clean === 'انجليزي' ||
    clean === 'الإنجليزية' ||
    clean === 'الانجليزية'
  ) {
    return 'en';
  }
  if (nationality && isEgyptianNationality(nationality)) {
    return 'ar';
  }
  return 'en';
}

export function resolveCustomerLanguageForNationality(
  nationality?: string | null,
  preferredLanguage?: string | null
): CustomerLanguageCode {
  if (isEgyptianNationality(nationality)) {
    return 'ar';
  }
  const norm = normalizeCustomerLanguage(preferredLanguage);
  return norm === 'ar' ? 'en' : norm;
}

export function normalizeStrictTranslationLang(
  lang?: string | null
): TranslatedLanguageCode | null {
  const clean = (lang || '').trim().toLowerCase();
  if (clean === 'en' || clean === 'de' || clean === 'ru') return clean;
  return null;
}

export function getCustomerLanguageLabel(lang?: string | null, uiLang: string = 'ar'): string {
  const norm = normalizeCustomerLanguage(lang);
  const opt =
    ALL_CUSTOMER_LANGUAGE_OPTIONS.find((o) => o.code === norm) || CUSTOMER_LANGUAGE_OPTIONS[0];
  if (uiLang === 'de') return opt.labelDe;
  if (uiLang === 'ru') return opt.labelRu;
  if (uiLang === 'en') return opt.labelEn;
  return opt.labelAr;
}

export interface StorefrontLanguageOption {
  code: string;
  label: string;
  nativeLabel: string;
  dir: 'rtl' | 'ltr';
}

export const STOREFRONT_LANGUAGES: StorefrontLanguageOption[] = [
  { code: 'en', label: 'الإنجليزي', nativeLabel: 'English', dir: 'ltr' },
  { code: 'de', label: 'الألماني', nativeLabel: 'Deutsch', dir: 'ltr' },
  { code: 'ru', label: 'الروسي', nativeLabel: 'Русский', dir: 'ltr' },
  { code: 'ar', label: 'العربية', nativeLabel: 'العربية', dir: 'rtl' }
];

export type TranslationEntry = {
  name?: string;
  description?: string;
  summary?: string;
  highlights?: string[];
  importantInfo?: string[];
  whatToBring?: string[];
  notAllowed?: string[];
  knowBeforeYouGo?: string[];
  notSuitableFor?: string[];
  locationCity?: string;
  locationSite?: string;
};

export type TranslationsJsonMap = Record<string, TranslationEntry>;

export interface TranslatableEntityShape {
  id?: string;
  name?: string;
  description?: string;
  summary?: string;
  notes?: string;
  tripNature?: string;
  highlights?: string[];
  importantInfo?: string[];
  whatToBring?: string[];
  notAllowed?: string[];
  knowBeforeYouGo?: string[];
  notSuitableFor?: string[];
  location?: {
    city?: string;
    primarySite?: string;
    itinerary?: Activity['location']['itinerary'];
  };
  inclusions?: Partial<Activity['inclusions']>;
  safetyRules?: Partial<Activity['safetyRules']>;
  cancellationPolicy?: Partial<Activity['cancellationPolicy']>;
  ageRanges?: Partial<Activity['ageRanges']>;
  translations?: TranslationsJsonMap;
}

/**
 * Temporary circuit switch to pause outbound translation API requests while
 * keeping static UI dictionaries and existing saved translations active.
 */
export const IS_TRANSLATION_API_PAUSED = true;

let clientTranslateCooldownUntil = 0;

export function isTranslateClientCoolingDown(): boolean {
  return IS_TRANSLATION_API_USED_OR_COOLDOWN();
}

function IS_TRANSLATION_API_USED_OR_COOLDOWN(): boolean {
  return IS_TRANSLATION_API_PAUSED || Date.now() < clientTranslateCooldownUntil;
}

async function callTranslateApi(
  items: Array<{ key: string; text: string }>,
  sourceLang: string,
  targetLang: string
): Promise<Record<string, string>> {
  if (IS_TRANSLATION_API_PAUSED) return {};
  if (items.length === 0) return {};
  if (Date.now() < clientTranslateCooldownUntil) return {};
  try {
    const res = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items, sourceLang, targetLang })
    });
    if (res.status === 429 || res.status === 503) {
      clientTranslateCooldownUntil = Date.now() + 15_000;
      return {};
    }
    if (!res.ok) return {};
    const data = (await res.json()) as { translations?: Record<string, string>; paused?: boolean };
    if (data.paused) return {};
    return data.translations || {};
  } catch {
    return {};
  }
}

function stableHash32(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function cleanStr(val?: string | null): string {
  return typeof val === 'string' ? val.trim() : '';
}

function cleanStrArr(arr?: Array<string | null | undefined>): string[] {
  if (!Array.isArray(arr)) return [];
  return arr.map((s) => cleanStr(s)).filter(Boolean);
}

const ARABIC_CHAR_REGEX = /[\u0600-\u06FF]/;

export function hasArabicChars(val?: string | null): boolean {
  return typeof val === 'string' && ARABIC_CHAR_REGEX.test(val);
}

function isRepeatedNoiseString(val: string): boolean {
  const t = val.trim();
  return t.length >= 5 && /^(.)\1{4,}$/i.test(t);
}

export function isTranslationRecordCompleteForEntity(
  entity: TranslatableEntityShape,
  row?: ActivityTranslationRecord | null
): boolean {
  if (!row || row.sourceHash !== computeTranslationSourceHash(entity)) return false;
  const f = row.translatedFields;
  if (!f) return false;
  if (cleanStr(entity.name) && (!cleanStr(f.name) || hasArabicChars(f.name))) return false;
  const srcDesc = cleanStr(entity.description || entity.notes);
  if (srcDesc && (!cleanStr(f.description) || hasArabicChars(f.description))) return false;
  const srcSummary = cleanStr(entity.summary);
  if (srcSummary && (!cleanStr(f.summary) || hasArabicChars(f.summary))) return false;
  return true;
}

function buildEnglishSourceEntity(
  entity: TranslatableEntityShape & { id: string },
  enFields: TranslatedActivityFields
): TranslatableEntityShape & { id: string } {
  return {
    ...entity,
    name: cleanStr(enFields.name) || entity.name,
    summary: cleanStr(enFields.summary) || entity.summary,
    description: cleanStr(enFields.description) || entity.description || entity.notes,
    tripNature: cleanStr(enFields.tripNature) || entity.tripNature,
    highlights:
      Array.isArray(enFields.highlights) && enFields.highlights.length > 0
        ? enFields.highlights
        : entity.highlights,
    importantInfo:
      Array.isArray(enFields.importantInfo) && enFields.importantInfo.length > 0
        ? enFields.importantInfo
        : entity.importantInfo,
    whatToBring:
      Array.isArray(enFields.whatToBring) && enFields.whatToBring.length > 0
        ? enFields.whatToBring
        : entity.whatToBring,
    notAllowed:
      Array.isArray(enFields.notAllowed) && enFields.notAllowed.length > 0
        ? enFields.notAllowed
        : entity.notAllowed,
    knowBeforeYouGo:
      Array.isArray(enFields.knowBeforeYouGo) && enFields.knowBeforeYouGo.length > 0
        ? enFields.knowBeforeYouGo
        : entity.knowBeforeYouGo,
    notSuitableFor:
      Array.isArray(enFields.notSuitableFor) && enFields.notSuitableFor.length > 0
        ? enFields.notSuitableFor
        : entity.notSuitableFor,
    location: entity.location
      ? {
          ...entity.location,
          city: cleanStr(enFields.locationCity) || entity.location.city,
          primarySite: cleanStr(enFields.locationSite) || entity.location.primarySite,
          itinerary: (entity.location.itinerary || []).map((wp) => {
            const match = enFields.itinerary?.find((m) => m.id === wp.id);
            return match
              ? {
                  ...wp,
                  name: cleanStr(match.name) || wp.name,
                  description: cleanStr(match.description) || wp.description
                }
              : wp;
          })
        }
      : undefined,
    inclusions: entity.inclusions
      ? {
          ...entity.inclusions,
          meals: enFields.inclusions?.meals || entity.inclusions.meals,
          drinks: enFields.inclusions?.drinks || entity.inclusions.drinks,
          equipmentProvided:
            enFields.inclusions?.equipmentProvided || entity.inclusions.equipmentProvided,
          notIncluded: enFields.inclusions?.notIncluded || entity.inclusions.notIncluded,
          paidAddons: (entity.inclusions.paidAddons || []).map((ad) => {
            const match = enFields.inclusions?.paidAddons?.find((m) => m.id === ad.id);
            return match
              ? {
                  ...ad,
                  title: cleanStr(match.title) || ad.title,
                  unitLabel: cleanStr(match.unitLabel) || ad.unitLabel
                }
              : ad;
          })
        }
      : undefined,
    safetyRules: entity.safetyRules
      ? {
          ...entity.safetyRules,
          clientPrerequisites:
            enFields.safetyRules?.clientPrerequisites || entity.safetyRules.clientPrerequisites,
          attireGearNotes:
            cleanStr(enFields.safetyRules?.attireGearNotes) || entity.safetyRules.attireGearNotes,
          safetyInstructions:
            cleanStr(enFields.safetyRules?.safetyInstructions) ||
            entity.safetyRules.safetyInstructions,
          insuranceCoverage:
            cleanStr(enFields.safetyRules?.insuranceCoverage) ||
            entity.safetyRules.insuranceCoverage,
          additionalNotes:
            cleanStr(enFields.safetyRules?.additionalNotes) || entity.safetyRules.additionalNotes
        }
      : undefined,
    cancellationPolicy: entity.cancellationPolicy
      ? {
          ...entity.cancellationPolicy,
          name: cleanStr(enFields.cancellationPolicy?.name) || entity.cancellationPolicy.name,
          customTerms:
            cleanStr(enFields.cancellationPolicy?.customTerms) ||
            entity.cancellationPolicy.customTerms
        }
      : undefined,
    ageRanges: entity.ageRanges
      ? {
          ...entity.ageRanges,
          adult: cleanStr(enFields.ageRanges?.adult) || entity.ageRanges.adult,
          child: cleanStr(enFields.ageRanges?.child) || entity.ageRanges.child,
          infant: cleanStr(enFields.ageRanges?.infant) || entity.ageRanges.infant
        }
      : undefined
  };
}

/**
 * Computes a deterministic hash of ALL subscriber-entered text fields so edits
 * automatically invalidate stale rows in `activity_translations`.
 */
export function computeTranslationSourceHash(entity: TranslatableEntityShape): string {
  const canonical = {
    name: cleanStr(entity.name),
    summary: cleanStr(entity.summary),
    description: cleanStr(entity.description || entity.notes),
    highlights: cleanStrArr(entity.highlights),
    importantInfo: cleanStrArr(entity.importantInfo),
    whatToBring: cleanStrArr(entity.whatToBring),
    notAllowed: cleanStrArr(entity.notAllowed),
    knowBeforeYouGo: cleanStrArr(entity.knowBeforeYouGo),
    notSuitableFor: cleanStrArr(entity.notSuitableFor),
    tripNature: cleanStr(entity.tripNature),
    locationCity: cleanStr(entity.location?.city),
    locationSite: cleanStr(entity.location?.primarySite),
    itinerary: (entity.location?.itinerary || []).map((wp) => ({
      id: cleanStr(wp.id),
      name: cleanStr(wp.name),
      description: cleanStr(wp.description)
    })),
    inclusions: {
      meals: cleanStrArr(entity.inclusions?.meals),
      drinks: cleanStrArr(entity.inclusions?.drinks),
      equipmentProvided: cleanStrArr(entity.inclusions?.equipmentProvided),
      notIncluded: cleanStrArr(entity.inclusions?.notIncluded),
      paidAddons: (entity.inclusions?.paidAddons || []).map((ad) => ({
        id: cleanStr(ad.id),
        title: cleanStr(ad.title),
        unitLabel: cleanStr(ad.unitLabel)
      }))
    },
    safetyRules: {
      clientPrerequisites: cleanStrArr(entity.safetyRules?.clientPrerequisites),
      attireGearNotes: cleanStr(entity.safetyRules?.attireGearNotes),
      safetyInstructions: cleanStr(entity.safetyRules?.safetyInstructions),
      insuranceCoverage: cleanStr(entity.safetyRules?.insuranceCoverage),
      additionalNotes: cleanStr(entity.safetyRules?.additionalNotes)
    },
    cancellationPolicy: {
      name: cleanStr(entity.cancellationPolicy?.name),
      customTerms: cleanStr(entity.cancellationPolicy?.customTerms)
    },
    ageRanges: {
      adult: cleanStr(entity.ageRanges?.adult),
      child: cleanStr(entity.ageRanges?.child),
      infant: cleanStr(entity.ageRanges?.infant)
    }
  };
  return stableHash32(JSON.stringify(canonical));
}

export function buildFlattenedTranslationItems(
  entity: TranslatableEntityShape
): Array<{ key: string; text: string }> {
  const items: Array<{ key: string; text: string }> = [];
  const push = (key: string, val?: string | null) => {
    const t = cleanStr(val);
    if (t) items.push({ key, text: t });
  };
  const pushArr = (prefix: string, arr?: Array<string | null | undefined>) => {
    cleanStrArr(arr).forEach((v, idx) => {
      items.push({ key: `${prefix}_${idx}`, text: v });
    });
  };

  push('name', entity.name);
  push('summary', entity.summary);
  push('description', entity.description || entity.notes);
  push('tripNature', entity.tripNature);
  push('locationCity', entity.location?.city);
  push('locationSite', entity.location?.primarySite);
  pushArr('hl', entity.highlights);
  pushArr('imp', entity.importantInfo);
  pushArr('brg', entity.whatToBring);
  pushArr('nal', entity.notAllowed);
  pushArr('kbg', entity.knowBeforeYouGo);
  pushArr('nsf', entity.notSuitableFor);

  (entity.location?.itinerary || []).forEach((wp, idx) => {
    push(`wp_name_${idx}`, wp.name);
    push(`wp_desc_${idx}`, wp.description);
  });

  pushArr('inc_meal', entity.inclusions?.meals);
  pushArr('inc_drink', entity.inclusions?.drinks);
  pushArr('inc_equip', entity.inclusions?.equipmentProvided);
  pushArr('inc_not', entity.inclusions?.notIncluded);

  (entity.inclusions?.paidAddons || []).forEach((ad, idx) => {
    push(`addon_title_${idx}`, ad.title);
    push(`addon_unit_${idx}`, ad.unitLabel);
  });

  pushArr('saf_pre', entity.safetyRules?.clientPrerequisites);
  push('saf_attire', entity.safetyRules?.attireGearNotes);
  push('saf_inst', entity.safetyRules?.safetyInstructions);
  push('saf_ins', entity.safetyRules?.insuranceCoverage);
  push('saf_notes', entity.safetyRules?.additionalNotes);

  push('pol_name', entity.cancellationPolicy?.name);
  push('pol_terms', entity.cancellationPolicy?.customTerms);

  push('age_adult', entity.ageRanges?.adult);
  push('age_child', entity.ageRanges?.child);
  push('age_infant', entity.ageRanges?.infant);

  return items;
}

export function buildTranslatedFieldsFromFlatMap(
  entity: TranslatableEntityShape,
  translatedMap: Record<string, string>,
  fallbackFields?: Partial<TranslatedActivityFields>
): TranslatedActivityFields {
  const pick = (key: string, sourceVal?: string | null, prevVal?: string): string => {
    const tr = cleanStr(translatedMap[key]);
    if (tr) return tr;
    const prev = cleanStr(prevVal);
    if (prev) return prev;
    return cleanStr(sourceVal);
  };

  const mapArr = (
    prefix: string,
    sourceArr?: Array<string | null | undefined>,
    prevArr?: string[]
  ): string[] | undefined => {
    const cleaned = cleanStrArr(sourceArr);
    if (cleaned.length === 0) return undefined;
    return cleaned.map((orig, idx) => {
      const tr = cleanStr(translatedMap[`${prefix}_${idx}`]);
      if (tr) return tr;
      const prev = cleanStr(prevArr?.[idx]);
      return prev || orig;
    });
  };

  const itinerarySource = entity.location?.itinerary || [];
  const itinerary =
    itinerarySource.length > 0
      ? itinerarySource.map((wp, idx) => {
          const prevWp = fallbackFields?.itinerary?.find((p) => p.id === wp.id);
          const desc = pick(`wp_desc_${idx}`, wp.description, prevWp?.description);
          return {
            id: wp.id,
            name: pick(`wp_name_${idx}`, wp.name, prevWp?.name),
            ...(desc ? { description: desc } : {})
          };
        })
      : undefined;

  const meals = mapArr('inc_meal', entity.inclusions?.meals, fallbackFields?.inclusions?.meals);
  const drinks = mapArr('inc_drink', entity.inclusions?.drinks, fallbackFields?.inclusions?.drinks);
  const equipmentProvided = mapArr(
    'inc_equip',
    entity.inclusions?.equipmentProvided,
    fallbackFields?.inclusions?.equipmentProvided
  );
  const notIncluded = mapArr(
    'inc_not',
    entity.inclusions?.notIncluded,
    fallbackFields?.inclusions?.notIncluded
  );

  const addonsSource = entity.inclusions?.paidAddons || [];
  const paidAddons =
    addonsSource.length > 0
      ? addonsSource.map((ad, idx) => {
          const prevAd = fallbackFields?.inclusions?.paidAddons?.find((p) => p.id === ad.id);
          const unitLabel = pick(`addon_unit_${idx}`, ad.unitLabel, prevAd?.unitLabel);
          return {
            id: ad.id,
            title: pick(`addon_title_${idx}`, ad.title, prevAd?.title),
            ...(unitLabel ? { unitLabel } : {})
          };
        })
      : undefined;

  const inclusionsObj =
    meals || drinks || equipmentProvided || notIncluded || paidAddons
      ? {
          ...(meals ? { meals } : {}),
          ...(drinks ? { drinks } : {}),
          ...(equipmentProvided ? { equipmentProvided } : {}),
          ...(notIncluded ? { notIncluded } : {}),
          ...(paidAddons ? { paidAddons } : {})
        }
      : undefined;

  const clientPrerequisites = mapArr(
    'saf_pre',
    entity.safetyRules?.clientPrerequisites,
    fallbackFields?.safetyRules?.clientPrerequisites
  );
  const attireGearNotes = pick(
    'saf_attire',
    entity.safetyRules?.attireGearNotes,
    fallbackFields?.safetyRules?.attireGearNotes
  );
  const safetyInstructions = pick(
    'saf_inst',
    entity.safetyRules?.safetyInstructions,
    fallbackFields?.safetyRules?.safetyInstructions
  );
  const insuranceCoverage = pick(
    'saf_ins',
    entity.safetyRules?.insuranceCoverage,
    fallbackFields?.safetyRules?.insuranceCoverage
  );
  const additionalNotes = pick(
    'saf_notes',
    entity.safetyRules?.additionalNotes,
    fallbackFields?.safetyRules?.additionalNotes
  );

  const safetyObj =
    clientPrerequisites ||
    attireGearNotes ||
    safetyInstructions ||
    insuranceCoverage ||
    additionalNotes
      ? {
          ...(clientPrerequisites ? { clientPrerequisites } : {}),
          ...(attireGearNotes ? { attireGearNotes } : {}),
          ...(safetyInstructions ? { safetyInstructions } : {}),
          ...(insuranceCoverage ? { insuranceCoverage } : {}),
          ...(additionalNotes ? { additionalNotes } : {})
        }
      : undefined;

  const polName = pick(
    'pol_name',
    entity.cancellationPolicy?.name,
    fallbackFields?.cancellationPolicy?.name
  );
  const polTerms = pick(
    'pol_terms',
    entity.cancellationPolicy?.customTerms,
    fallbackFields?.cancellationPolicy?.customTerms
  );
  const policyObj =
    polName || polTerms
      ? {
          ...(polName ? { name: polName } : {}),
          ...(polTerms ? { customTerms: polTerms } : {})
        }
      : undefined;

  const ageAdult = pick('age_adult', entity.ageRanges?.adult, fallbackFields?.ageRanges?.adult);
  const ageChild = pick('age_child', entity.ageRanges?.child, fallbackFields?.ageRanges?.child);
  const ageInfant = pick('age_infant', entity.ageRanges?.infant, fallbackFields?.ageRanges?.infant);
  const ageObj =
    ageAdult || ageChild || ageInfant
      ? {
          ...(ageAdult ? { adult: ageAdult } : {}),
          ...(ageChild ? { child: ageChild } : {}),
          ...(ageInfant ? { infant: ageInfant } : {})
        }
      : undefined;

  const summary = pick('summary', entity.summary, fallbackFields?.summary);
  const highlights = mapArr('hl', entity.highlights, fallbackFields?.highlights);
  const importantInfo = mapArr('imp', entity.importantInfo, fallbackFields?.importantInfo);
  const whatToBring = mapArr('brg', entity.whatToBring, fallbackFields?.whatToBring);
  const notAllowed = mapArr('nal', entity.notAllowed, fallbackFields?.notAllowed);
  const knowBeforeYouGo = mapArr('kbg', entity.knowBeforeYouGo, fallbackFields?.knowBeforeYouGo);
  const notSuitableFor = mapArr('nsf', entity.notSuitableFor, fallbackFields?.notSuitableFor);
  const tripNature = pick('tripNature', entity.tripNature, fallbackFields?.tripNature);
  const locationCity = pick('locationCity', entity.location?.city, fallbackFields?.locationCity);
  const locationSite = pick(
    'locationSite',
    entity.location?.primarySite,
    fallbackFields?.locationSite
  );

  return {
    name: pick('name', entity.name, fallbackFields?.name),
    description: pick('description', entity.description || entity.notes, fallbackFields?.description),
    ...(summary ? { summary } : {}),
    ...(highlights ? { highlights } : {}),
    ...(importantInfo ? { importantInfo } : {}),
    ...(whatToBring ? { whatToBring } : {}),
    ...(notAllowed ? { notAllowed } : {}),
    ...(knowBeforeYouGo ? { knowBeforeYouGo } : {}),
    ...(notSuitableFor ? { notSuitableFor } : {}),
    ...(tripNature ? { tripNature } : {}),
    ...(locationCity ? { locationCity } : {}),
    ...(locationSite ? { locationSite } : {}),
    ...(itinerary ? { itinerary } : {}),
    ...(inclusionsObj ? { inclusions: inclusionsObj } : {}),
    ...(safetyObj ? { safetyRules: safetyObj } : {}),
    ...(policyObj ? { cancellationPolicy: policyObj } : {}),
    ...(ageObj ? { ageRanges: ageObj } : {})
  };
}

/**
 * Translates all subscriber-entered fields of an activity or trip into a single
 * `ActivityTranslationRecord` row for `targetLang` (`'en' | 'de' | 'ru'`),
 * skipping translation when `existingRow` already has a matching `sourceHash`.
 */
export async function translateEntityIntoTranslationRecord(
  entity: TranslatableEntityShape & { id: string },
  entityType: TranslationEntityType,
  targetLang: TranslatedLanguageCode,
  existingRow?: ActivityTranslationRecord | null,
  enPivotRow?: ActivityTranslationRecord | null
): Promise<{ record: ActivityTranslationRecord; didChange: boolean }> {
  const sourceHash = computeTranslationSourceHash(entity);
  const nowIso = new Date().toISOString();

  if (isTranslationRecordCompleteForEntity(entity, existingRow)) {
    return { record: existingRow!, didChange: false };
  }

  const canUseEnPivot =
    targetLang !== 'en' &&
    Boolean(enPivotRow && isTranslationRecordCompleteForEntity(entity, enPivotRow));
  const sourceEntity =
    canUseEnPivot && enPivotRow
      ? buildEnglishSourceEntity(entity, enPivotRow.translatedFields)
      : entity;
  const effectiveSourceLang = canUseEnPivot ? 'en' : 'ar';

  const items = buildFlattenedTranslationItems(sourceEntity);
  if (items.length === 0) {
    const emptyRecord: ActivityTranslationRecord = {
      id: `${entityType}:${entity.id}:${targetLang}`,
      entityType,
      activityId: entity.id,
      languageCode: targetLang,
      name: cleanStr(entity.name),
      sourceHash,
      translatedFields: {
        name: cleanStr(entity.name),
        description: cleanStr(entity.description || entity.notes)
      },
      createdAt: existingRow?.createdAt || nowIso,
      updatedAt: nowIso
    };
    return { record: emptyRecord, didChange: !existingRow };
  }

  const noiseItems = items.filter((it) => isRepeatedNoiseString(it.text));
  const translatableItems = items.filter((it) => !isRepeatedNoiseString(it.text));

  let translatedMap: Record<string, string> = {};
  if (translatableItems.length > 0) {
    translatedMap = await callTranslateApi(translatableItems, effectiveSourceLang, targetLang);
    if (Object.keys(translatedMap).length === 0) {
      return {
        record: existingRow || {
          id: `${entityType}:${entity.id}:${targetLang}`,
          entityType,
          activityId: entity.id,
          languageCode: targetLang,
          name: cleanStr(entity.name),
          sourceHash: '',
          translatedFields: {
            name: cleanStr(entity.name),
            description: cleanStr(entity.description || entity.notes)
          },
          createdAt: nowIso,
          updatedAt: nowIso
        },
        didChange: false
      };
    }
  }

  for (const noise of noiseItems) {
    translatedMap[noise.key] = noise.text;
  }

  const translatedFields = buildTranslatedFieldsFromFlatMap(
    entity,
    translatedMap,
    existingRow?.translatedFields
  );

  const record: ActivityTranslationRecord = {
    id: `${entityType}:${entity.id}:${targetLang}`,
    entityType,
    activityId: entity.id,
    languageCode: targetLang,
    name: translatedFields.name || cleanStr(entity.name),
    sourceHash,
    translatedFields,
    createdAt: existingRow?.createdAt || nowIso,
    updatedAt: nowIso
  };

  return { record, didChange: true };
}

/**
 * On subscriber create/update:
 * - Always keeps `'en'` row up-to-date in `activity_translations`.
 * - Refreshes any ALREADY existing `'de'` / `'ru'` rows sequentially via English pivot if `sourceHash` changed.
 * - Never pre-creates `'de'` or `'ru'` rows when not yet needed.
 */
export async function syncTranslationRowsOnEntitySave(
  entity: TranslatableEntityShape & { id: string },
  entityType: TranslationEntityType,
  existingRowsForEntity: ActivityTranslationRecord[]
): Promise<ActivityTranslationRecord[]> {
  const byLang = new Map<TranslatedLanguageCode, ActivityTranslationRecord>();
  existingRowsForEntity.forEach((r) => {
    if (r.languageCode === 'en' || r.languageCode === 'de' || r.languageCode === 'ru') {
      byLang.set(r.languageCode, r);
    }
  });

  const changedRecords: ActivityTranslationRecord[] = [];
  const enRes = await translateEntityIntoTranslationRecord(
    entity,
    entityType,
    'en',
    byLang.get('en')
  );
  if (enRes.didChange) {
    changedRecords.push(enRes.record);
  }

  const extraLangs: TranslatedLanguageCode[] = [];
  if (byLang.has('de')) extraLangs.push('de');
  if (byLang.has('ru')) extraLangs.push('ru');

  for (const lang of extraLangs) {
    const res = await translateEntityIntoTranslationRecord(
      entity,
      entityType,
      lang,
      byLang.get(lang),
      enRes.record
    );
    if (res.didChange) {
      changedRecords.push(res.record);
    }
  }

  return changedRecords;
}

// ---------------------------------------------------------------------------
// Localized Field Readers (reading from separate ActivityTranslationRecord row)
// ---------------------------------------------------------------------------

function resolveActiveFields(
  entity: TranslatableEntityShape | undefined | null,
  lang: string,
  translationRow?: ActivityTranslationRecord | null,
  enFallbackRow?: ActivityTranslationRecord | null
): {
  primary?: Partial<TranslatedActivityFields>;
  enFallback?: Partial<TranslatedActivityFields>;
} {
  const rowFields = translationRow?.translatedFields;
  const legacyPrimary = entity?.translations?.[lang];
  const enRowFields = enFallbackRow?.translatedFields;
  const legacyEn = entity?.translations?.en;
  return {
    primary: rowFields || legacyPrimary,
    enFallback: enRowFields || legacyEn
  };
}

export function getLocalizedField(
  entity: TranslatableEntityShape | undefined | null,
  lang: string,
  field: 'name' | 'description' | 'summary' | 'tripNature',
  translationRow?: ActivityTranslationRecord | null,
  enFallbackRow?: ActivityTranslationRecord | null
): string {
  if (!entity) return '';
  const baseVal =
    field === 'name'
      ? entity.name || ''
      : field === 'summary'
        ? entity.summary || ''
        : field === 'tripNature'
          ? entity.tripNature || ''
          : entity.description || entity.notes || '';
  if (!lang || lang === 'ar') return baseVal;

  const { primary, enFallback } = resolveActiveFields(entity, lang, translationRow, enFallbackRow);
  const localized = primary?.[field]?.trim();
  const enVal = lang !== 'en' ? enFallback?.[field]?.trim() : '';

  if (localized && (!hasArabicChars(localized) || !enVal || hasArabicChars(enVal))) {
    return localized;
  }
  if (enVal) {
    return enVal;
  }
  return baseVal;
}

export type LocalizedListFieldKey =
  | 'highlights'
  | 'importantInfo'
  | 'whatToBring'
  | 'notAllowed'
  | 'knowBeforeYouGo'
  | 'notSuitableFor';

export function getLocalizedListField(
  entity: TranslatableEntityShape | undefined | null,
  lang: string,
  field: LocalizedListFieldKey,
  translationRow?: ActivityTranslationRecord | null,
  enFallbackRow?: ActivityTranslationRecord | null
): string[] {
  const base = ((entity?.[field] as string[] | undefined) || []).filter(Boolean);
  if (!entity || !lang || lang === 'ar') return base;
  const { primary, enFallback } = resolveActiveFields(entity, lang, translationRow, enFallbackRow);
  const localized = primary?.[field] as string[] | undefined;
  if (Array.isArray(localized) && localized.length > 0) return localized;
  if (lang !== 'en') {
    const enVal = enFallback?.[field] as string[] | undefined;
    if (Array.isArray(enVal) && enVal.length > 0) return enVal;
  }
  return base;
}

export function getLocalizedHighlights(
  entity: TranslatableEntityShape | undefined | null,
  lang: string,
  translationRow?: ActivityTranslationRecord | null,
  enFallbackRow?: ActivityTranslationRecord | null
): string[] {
  return getLocalizedListField(entity, lang, 'highlights', translationRow, enFallbackRow);
}

export function getLocalizedLocation(
  entity: TranslatableEntityShape | undefined | null,
  lang: string,
  translationRow?: ActivityTranslationRecord | null,
  enFallbackRow?: ActivityTranslationRecord | null
): { city: string; primarySite: string } {
  const baseCity = entity?.location?.city || '';
  const baseSite = entity?.location?.primarySite || '';
  if (!entity || !lang || lang === 'ar') {
    return { city: baseCity, primarySite: baseSite };
  }
  const { primary, enFallback } = resolveActiveFields(entity, lang, translationRow, enFallbackRow);
  return {
    city:
      primary?.locationCity?.trim() ||
      (lang !== 'en' ? enFallback?.locationCity?.trim() : '') ||
      baseCity,
    primarySite:
      primary?.locationSite?.trim() ||
      (lang !== 'en' ? enFallback?.locationSite?.trim() : '') ||
      baseSite
  };
}

export function getLocalizedItinerary<
  T extends { id: string; name: string; description?: string }
>(
  itinerary: T[] | undefined,
  lang: string,
  translationRow?: ActivityTranslationRecord | null,
  enFallbackRow?: ActivityTranslationRecord | null
): T[] {
  if (!Array.isArray(itinerary) || itinerary.length === 0) return [];
  if (!lang || lang === 'ar') return itinerary;
  const primaryList = translationRow?.translatedFields?.itinerary || [];
  const enList = lang !== 'en' ? enFallbackRow?.translatedFields?.itinerary || [] : [];
  return itinerary.map((wp) => {
    const matchPrimary = primaryList.find((item) => item.id === wp.id);
    const matchEn = enList.find((item) => item.id === wp.id);
    return {
      ...wp,
      name: matchPrimary?.name?.trim() || matchEn?.name?.trim() || wp.name,
      description:
        matchPrimary?.description?.trim() || matchEn?.description?.trim() || wp.description
    };
  });
}

export function getLocalizedPaidAddons<
  T extends { id: string; title: string; unitLabel?: string }
>(
  paidAddons: T[] | undefined,
  lang: string,
  translationRow?: ActivityTranslationRecord | null,
  enFallbackRow?: ActivityTranslationRecord | null
): T[] {
  if (!Array.isArray(paidAddons) || paidAddons.length === 0) return [];
  if (!lang || lang === 'ar') return paidAddons;
  const primaryList = translationRow?.translatedFields?.inclusions?.paidAddons || [];
  const enList =
    lang !== 'en' ? enFallbackRow?.translatedFields?.inclusions?.paidAddons || [] : [];
  return paidAddons.map((ad) => {
    const matchPrimary = primaryList.find((item) => item.id === ad.id);
    const matchEn = enList.find((item) => item.id === ad.id);
    return {
      ...ad,
      title: matchPrimary?.title?.trim() || matchEn?.title?.trim() || ad.title,
      unitLabel: matchPrimary?.unitLabel?.trim() || matchEn?.unitLabel?.trim() || ad.unitLabel
    };
  });
}

export function getLocalizedCancellationPolicy(
  policy: { name?: string; customTerms?: string } | undefined | null,
  lang: string,
  translationRow?: ActivityTranslationRecord | null,
  enFallbackRow?: ActivityTranslationRecord | null
): { name: string; customTerms: string } {
  const baseName = policy?.name || '';
  const baseTerms = policy?.customTerms || '';
  if (!lang || lang === 'ar') {
    return { name: baseName, customTerms: baseTerms };
  }
  const primary = translationRow?.translatedFields?.cancellationPolicy;
  const enPol = lang !== 'en' ? enFallbackRow?.translatedFields?.cancellationPolicy : undefined;
  return {
    name: primary?.name?.trim() || enPol?.name?.trim() || baseName,
    customTerms: primary?.customTerms?.trim() || enPol?.customTerms?.trim() || baseTerms
  };
}

/**
 * Legacy helper retained for non-activity entities (e.g. EquipmentItem, LogisticsVehicle).
 * Activities & Trips now persist translations in the separate `activity_translations` table.
 */
export async function buildMergedJsonTranslationsOnSave<T extends TranslatableEntityShape>(
  entity: T,
  options?: { forceRefreshEnglish?: boolean; previousEntity?: TranslatableEntityShape }
): Promise<TranslationsJsonMap> {
  const existing = (entity.translations || {}) as TranslationsJsonMap;
  const sourceName = cleanStr(entity.name);
  const sourceDesc = cleanStr(entity.description || entity.notes);
  const prev = options?.previousEntity;
  const nameChanged = Boolean(prev?.name && cleanStr(prev.name) !== sourceName);
  const descChanged = Boolean(
    (prev?.description || prev?.notes) && cleanStr(prev?.description || prev?.notes) !== sourceDesc
  );

  const items: Array<{ key: string; text: string }> = [];
  if (sourceName && (options?.forceRefreshEnglish || !existing.en?.name?.trim() || nameChanged)) {
    items.push({ key: 'name', text: sourceName });
  }
  if (sourceDesc && (options?.forceRefreshEnglish || !existing.en?.description?.trim() || descChanged)) {
    items.push({ key: 'description', text: sourceDesc });
  }

  const translatedEn = await callTranslateApi(items, 'ar', 'en');
  return {
    ...existing,
    en: {
      ...(existing.en || {}),
      name: translatedEn.name || existing.en?.name || sourceName,
      description: translatedEn.description || existing.en?.description || sourceDesc
    }
  };
}

const DYNAMIC_LABEL_CACHE_KEY = 'zanoza_dynamic_label_tr_v1';
const dynamicLabelMemoryCache = new Map<string, string>();
let dynamicLabelCacheLoaded = false;

function ensureDynamicLabelCacheLoaded() {
  if (dynamicLabelCacheLoaded) return;
  dynamicLabelCacheLoaded = true;
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(DYNAMIC_LABEL_CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, string>;
    Object.entries(parsed).forEach(([k, v]) => {
      if (typeof v === 'string' && v.trim()) {
        dynamicLabelMemoryCache.set(k, v);
      }
    });
  } catch {
    // ignore storage errors
  }
}

function persistDynamicLabelCache() {
  if (typeof window === 'undefined') return;
  try {
    const obj: Record<string, string> = {};
    dynamicLabelMemoryCache.forEach((v, k) => {
      obj[k] = v;
    });
    window.localStorage.setItem(DYNAMIC_LABEL_CACHE_KEY, JSON.stringify(obj));
  } catch {
    // ignore storage errors
  }
}

export function getCachedDynamicTranslation(text: string, targetLang: string): string | null {
  const clean = cleanStr(text);
  if (!clean || !targetLang || targetLang === 'ar') return null;
  ensureDynamicLabelCacheLoaded();
  return dynamicLabelMemoryCache.get(`${targetLang}:${clean}`) || null;
}

export async function translateDynamicTexts(
  texts: string[],
  targetLang: string
): Promise<Record<string, string>> {
  const normTarget = targetLang === 'de' || targetLang === 'ru' ? targetLang : 'en';
  if (!targetLang || targetLang === 'ar') return {};
  ensureDynamicLabelCacheLoaded();

  const uniqueMissing: string[] = [];
  const seen = new Set<string>();
  const resolved: Record<string, string> = {};

  for (const raw of texts) {
    const clean = cleanStr(raw);
    if (!clean || !hasArabicChars(clean) || seen.has(clean)) continue;
    seen.add(clean);
    const cached = dynamicLabelMemoryCache.get(`${normTarget}:${clean}`);
    if (cached && !hasArabicChars(cached)) {
      resolved[clean] = cached;
    } else {
      uniqueMissing.push(clean);
    }
  }

  if (uniqueMissing.length === 0 || IS_TRANSLATION_API_PAUSED) return resolved;

  // Pivot through English for cleaner German/Russian output
  const enItems: Array<{ key: string; text: string }> = [];
  const enByText = new Map<string, string>();
  uniqueMissing.forEach((text, idx) => {
    const cachedEn = dynamicLabelMemoryCache.get(`en:${text}`);
    if (cachedEn && !hasArabicChars(cachedEn)) {
      enByText.set(text, cachedEn);
    } else {
      enItems.push({ key: `lbl_${idx}`, text });
    }
  });

  if (enItems.length > 0) {
    const enRes = await callTranslateApi(enItems, 'ar', 'en');
    enItems.forEach((item) => {
      const tr = cleanStr(enRes[item.key]);
      if (tr && !hasArabicChars(tr)) {
        dynamicLabelMemoryCache.set(`en:${item.text}`, tr);
        enByText.set(item.text, tr);
        if (normTarget === 'en') {
          resolved[item.text] = tr;
        }
      }
    });
  }

  if (normTarget !== 'en') {
    const targetItems: Array<{ key: string; text: string; orig: string }> = [];
    uniqueMissing.forEach((orig, idx) => {
      const enText = enByText.get(orig);
      if (enText) {
        targetItems.push({ key: `t_${idx}`, text: enText, orig });
      }
    });
    if (targetItems.length > 0) {
      const trRes = await callTranslateApi(
        targetItems.map(({ key, text }) => ({ key, text })),
        'en',
        normTarget
      );
      targetItems.forEach((item) => {
        const tr = cleanStr(trRes[item.key]);
        if (tr && !hasArabicChars(tr)) {
          dynamicLabelMemoryCache.set(`${normTarget}:${item.orig}`, tr);
          resolved[item.orig] = tr;
        }
      });
    }
  }

  persistDynamicLabelCache();
  return resolved;
}


