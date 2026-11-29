export type CustomerLanguageCode = 'en' | 'de' | 'ru';

export interface CustomerLanguageOption {
  code: CustomerLanguageCode;
  labelAr: string;
  labelEn: string;
  labelDe: string;
  labelRu: string;
  nativeLabel: string;
  dir: 'ltr';
}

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

export function normalizeCustomerLanguage(lang?: string | null): CustomerLanguageCode {
  const clean = (lang || '').trim().toLowerCase();
  if (clean === 'de' || clean === 'german' || clean === 'ألماني' || clean === 'الالمانية' || clean === 'الألمانية') {
    return 'de';
  }
  if (clean === 'ru' || clean === 'russian' || clean === 'روسي' || clean === 'الروسية') {
    return 'ru';
  }
  return 'en';
}

export function getCustomerLanguageLabel(lang?: string | null, uiLang: string = 'ar'): string {
  const norm = normalizeCustomerLanguage(lang);
  const opt = CUSTOMER_LANGUAGE_OPTIONS.find((o) => o.code === norm) || CUSTOMER_LANGUAGE_OPTIONS[0];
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
  locationCity?: string;
  locationSite?: string;
};

export type TranslationsJsonMap = Record<string, TranslationEntry>;

export interface TranslatableEntityShape {
  name?: string;
  description?: string;
  summary?: string;
  notes?: string;
  highlights?: string[];
  location?: {
    city?: string;
    primarySite?: string;
  };
  translations?: TranslationsJsonMap;
}

async function callTranslateApi(
  items: Array<{ key: string; text: string }>,
  sourceLang: string,
  targetLang: string
): Promise<Record<string, string>> {
  if (items.length === 0) return {};
  try {
    const res = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items, sourceLang, targetLang })
    });
    if (!res.ok) return {};
    const data = (await res.json()) as { translations?: Record<string, string> };
    return data.translations || {};
  } catch {
    return {};
  }
}

function buildItemsFromEntity(
  entity: TranslatableEntityShape,
  flags: {
    needName: boolean;
    needDesc: boolean;
    needSummary: boolean;
    needHighlights: boolean;
    needCity: boolean;
    needSite: boolean;
  }
): Array<{ key: string; text: string }> {
  const sourceName = (entity.name || '').trim();
  const sourceDesc = (entity.description || entity.notes || '').trim();
  const sourceSummary = (entity.summary || '').trim();
  const sourceHighlights = (entity.highlights || []).map((h) => h.trim()).filter(Boolean);
  const sourceCity = (entity.location?.city || '').trim();
  const sourceSite = (entity.location?.primarySite || '').trim();

  const items: Array<{ key: string; text: string }> = [];
  if (flags.needName && sourceName) items.push({ key: 'name', text: sourceName });
  if (flags.needDesc && sourceDesc) items.push({ key: 'description', text: sourceDesc });
  if (flags.needSummary && sourceSummary) items.push({ key: 'summary', text: sourceSummary });
  if (flags.needHighlights && sourceHighlights.length > 0) {
    items.push({ key: 'highlights', text: sourceHighlights.join('\n') });
  }
  if (flags.needCity && sourceCity) items.push({ key: 'locationCity', text: sourceCity });
  if (flags.needSite && sourceSite) items.push({ key: 'locationSite', text: sourceSite });
  return items;
}

function mapTranslatedResultToEntry(
  translated: Record<string, string>,
  fallbackEntry: TranslationEntry | undefined,
  entity: TranslatableEntityShape
): TranslationEntry {
  const sourceName = (entity.name || '').trim();
  const sourceDesc = (entity.description || entity.notes || '').trim();
  const sourceSummary = (entity.summary || '').trim();
  const sourceHighlights = (entity.highlights || []).map((h) => h.trim()).filter(Boolean);
  const sourceCity = (entity.location?.city || '').trim();
  const sourceSite = (entity.location?.primarySite || '').trim();

  const parsedHighlights = translated.highlights
    ? translated.highlights
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
    : undefined;

  return {
    ...(fallbackEntry || {}),
    name: translated.name || fallbackEntry?.name || sourceName,
    description: translated.description || fallbackEntry?.description || sourceDesc,
    ...(sourceSummary || fallbackEntry?.summary
      ? { summary: translated.summary || fallbackEntry?.summary || sourceSummary }
      : {}),
    ...(parsedHighlights && parsedHighlights.length > 0
      ? { highlights: parsedHighlights }
      : fallbackEntry?.highlights && fallbackEntry.highlights.length > 0
        ? { highlights: fallbackEntry.highlights }
        : sourceHighlights.length > 0
          ? { highlights: sourceHighlights }
          : {}),
    ...(translated.locationCity || fallbackEntry?.locationCity || sourceCity
      ? { locationCity: translated.locationCity || fallbackEntry?.locationCity || sourceCity }
      : {}),
    ...(translated.locationSite || fallbackEntry?.locationSite || sourceSite
      ? { locationSite: translated.locationSite || fallbackEntry?.locationSite || sourceSite }
      : {})
  };
}

/**
 * Keeps the `translations` JSON field in English ONLY by default (`{ en: {...} }`).
 * Extra customer languages (`de`, `ru`) are NOT added by default — they are preserved/updated
 * only if already accumulated on the entity when a German or Russian customer previously visited.
 */
export async function buildMergedJsonTranslationsOnSave<T extends TranslatableEntityShape>(
  entity: T,
  options?: { forceRefreshEnglish?: boolean; previousEntity?: TranslatableEntityShape }
): Promise<TranslationsJsonMap> {
  const existing = (entity.translations || {}) as TranslationsJsonMap;
  const prev = options?.previousEntity;

  const sourceName = (entity.name || '').trim();
  const sourceDesc = (entity.description || entity.notes || '').trim();
  const sourceSummary = (entity.summary || '').trim();
  const sourceHighlights = (entity.highlights || []).map((h) => h.trim()).filter(Boolean);
  const sourceCity = (entity.location?.city || '').trim();
  const sourceSite = (entity.location?.primarySite || '').trim();

  const prevArName = (prev?.name ?? existing.ar?.name ?? '').trim();
  const prevArDesc = (prev?.description ?? prev?.notes ?? existing.ar?.description ?? '').trim();
  const prevArSummary = (prev?.summary ?? existing.ar?.summary ?? '').trim();
  const prevArHighlights = (prev?.highlights || existing.ar?.highlights || []).join('\n').trim();
  const prevArCity = (prev?.location?.city ?? existing.ar?.locationCity ?? '').trim();
  const prevArSite = (prev?.location?.primarySite ?? existing.ar?.locationSite ?? '').trim();

  const nameChanged = Boolean(prevArName && prevArName !== sourceName);
  const descChanged = Boolean(prevArDesc && prevArDesc !== sourceDesc);
  const summaryChanged = Boolean(prevArSummary && prevArSummary !== sourceSummary);
  const highlightsChanged = Boolean(prevArHighlights && prevArHighlights !== sourceHighlights.join('\n'));
  const cityChanged = Boolean(prevArCity && prevArCity !== sourceCity);
  const siteChanged = Boolean(prevArSite && prevArSite !== sourceSite);

  const prevEn = existing.en;
  const enItems = buildItemsFromEntity(entity, {
    needName: Boolean(sourceName) && (options?.forceRefreshEnglish || !prevEn?.name?.trim() || nameChanged),
    needDesc: Boolean(sourceDesc) && (options?.forceRefreshEnglish || !prevEn?.description?.trim() || descChanged),
    needSummary: Boolean(sourceSummary) && (options?.forceRefreshEnglish || !prevEn?.summary?.trim() || summaryChanged),
    needHighlights:
      sourceHighlights.length > 0 &&
      (options?.forceRefreshEnglish || !(prevEn?.highlights && prevEn.highlights.length > 0) || highlightsChanged),
    needCity: Boolean(sourceCity) && (options?.forceRefreshEnglish || !prevEn?.locationCity?.trim() || cityChanged),
    needSite: Boolean(sourceSite) && (options?.forceRefreshEnglish || !prevEn?.locationSite?.trim() || siteChanged)
  });

  const translatedEn = await callTranslateApi(enItems, 'ar', 'en');
  const nextEn = mapTranslatedResultToEntry(translatedEn, prevEn, entity);

  // Strictly hold ONLY `en` by default, plus any already-accumulated extra languages (`de` / `ru`)
  const nextTranslations: TranslationsJsonMap = {
    en: nextEn
  };

  for (const extraLang of ['de', 'ru'] as const) {
    const existingExtra = existing[extraLang];
    if (!existingExtra || (!existingExtra.name && !existingExtra.description)) {
      continue;
    }
    const extraItems = buildItemsFromEntity(entity, {
      needName: Boolean(sourceName) && (!existingExtra.name?.trim() || nameChanged),
      needDesc: Boolean(sourceDesc) && (!existingExtra.description?.trim() || descChanged),
      needSummary: Boolean(sourceSummary) && (!existingExtra.summary?.trim() || summaryChanged),
      needHighlights:
        sourceHighlights.length > 0 &&
        (!(existingExtra.highlights && existingExtra.highlights.length > 0) || highlightsChanged),
      needCity: Boolean(sourceCity) && (!existingExtra.locationCity?.trim() || cityChanged),
      needSite: Boolean(sourceSite) && (!existingExtra.locationSite?.trim() || siteChanged)
    });
    if (extraItems.length > 0) {
      const translatedExtra = await callTranslateApi(extraItems, 'ar', extraLang);
      nextTranslations[extraLang] = mapTranslatedResultToEntry(translatedExtra, existingExtra, entity);
    } else {
      nextTranslations[extraLang] = existingExtra;
    }
  }

  return nextTranslations;
}

/**
 * Translates an entity on-demand into `targetLang` (`'de'` or `'ru'`) when needed by a customer,
 * preserving `'en'` and any previously accumulated language in the JSON map (`en`, `de`, `ru`),
 * without polluting default records with unneeded languages.
 */
export async function translateEntityToLanguageOnDemand<T extends TranslatableEntityShape>(
  entity: T,
  targetLang: string
): Promise<{ entity: T; didChange: boolean; translations: TranslationsJsonMap }> {
  const cleanExisting: TranslationsJsonMap = {};
  if (entity.translations) {
    for (const [k, v] of Object.entries(entity.translations)) {
      if (k === 'ar') continue; // never store `ar` inside the translations JSON field
      if (v && (v.name || v.description || v.summary)) {
        cleanExisting[k] = v;
      }
    }
  }

  if (!targetLang || targetLang === 'ar') {
    return { entity, didChange: false, translations: cleanExisting };
  }

  const sourceName = (entity.name || '').trim();
  const sourceDesc = (entity.description || entity.notes || '').trim();
  const sourceSummary = (entity.summary || '').trim();
  const sourceHighlights = (entity.highlights || []).map((h) => h.trim()).filter(Boolean);
  const sourceCity = (entity.location?.city || '').trim();
  const sourceSite = (entity.location?.primarySite || '').trim();

  // Ensure English exists first (default base inside JSON field)
  const curEn = cleanExisting.en;
  const missingEnItems = buildItemsFromEntity(entity, {
    needName: Boolean(sourceName) && !curEn?.name?.trim(),
    needDesc: Boolean(sourceDesc) && !curEn?.description?.trim(),
    needSummary: Boolean(sourceSummary) && !curEn?.summary?.trim(),
    needHighlights:
      sourceHighlights.length > 0 && !(curEn?.highlights && curEn.highlights.length > 0),
    needCity: Boolean(sourceCity) && !curEn?.locationCity?.trim(),
    needSite: Boolean(sourceSite) && !curEn?.locationSite?.trim()
  });

  let updatedEn = curEn;
  let enDidUpdate = false;
  if (missingEnItems.length > 0) {
    const trEn = await callTranslateApi(missingEnItems, 'ar', 'en');
    if (Object.keys(trEn).length > 0) {
      updatedEn = mapTranslatedResultToEntry(trEn, curEn, entity);
      enDidUpdate = true;
    }
  }

  if (targetLang === 'en') {
    if (!enDidUpdate) {
      return { entity, didChange: false, translations: cleanExisting };
    }
    const merged: TranslationsJsonMap = {
      ...cleanExisting,
      en: updatedEn || { name: sourceName, description: sourceDesc }
    };
    return {
      entity: { ...entity, translations: merged },
      didChange: true,
      translations: merged
    };
  }

  const curLang = cleanExisting[targetLang];
  const targetItems = buildItemsFromEntity(entity, {
    needName: Boolean(sourceName) && !curLang?.name?.trim(),
    needDesc: Boolean(sourceDesc) && !curLang?.description?.trim(),
    needSummary: Boolean(sourceSummary) && !curLang?.summary?.trim(),
    needHighlights:
      sourceHighlights.length > 0 && !(curLang?.highlights && curLang.highlights.length > 0),
    needCity: Boolean(sourceCity) && !curLang?.locationCity?.trim(),
    needSite: Boolean(sourceSite) && !curLang?.locationSite?.trim()
  });

  if (targetItems.length === 0 && !enDidUpdate) {
    return { entity, didChange: false, translations: cleanExisting };
  }

  const translatedTarget =
    targetItems.length > 0 ? await callTranslateApi(targetItems, 'ar', targetLang) : {};

  if (Object.keys(translatedTarget).length === 0 && !enDidUpdate) {
    return { entity, didChange: false, translations: cleanExisting };
  }

  const nextLangEntry =
    Object.keys(translatedTarget).length > 0
      ? mapTranslatedResultToEntry(translatedTarget, curLang, entity)
      : curLang;

  const mergedTranslations: TranslationsJsonMap = {
    ...cleanExisting,
    en: updatedEn ||
      cleanExisting.en || {
        name: sourceName,
        description: sourceDesc
      },
    ...(nextLangEntry ? { [targetLang]: nextLangEntry } : {})
  };

  return {
    entity: {
      ...entity,
      translations: mergedTranslations
    },
    didChange: true,
    translations: mergedTranslations
  };
}

export function getLocalizedField(
  entity: TranslatableEntityShape | undefined | null,
  lang: string,
  field: 'name' | 'description' | 'summary'
): string {
  if (!entity) return '';
  const baseVal =
    field === 'name'
      ? entity.name || ''
      : field === 'summary'
        ? entity.summary || entity.description || ''
        : entity.description || entity.notes || '';
  if (!lang || lang === 'ar') return baseVal;
  const entry = entity.translations?.[lang];
  const localized = entry?.[field]?.trim();
  if (localized) return localized;
  if (lang !== 'en') {
    const enFallback = entity.translations?.en?.[field]?.trim();
    if (enFallback) return enFallback;
  }
  return baseVal;
}

export function getLocalizedHighlights(
  entity: TranslatableEntityShape | undefined | null,
  lang: string
): string[] {
  const base = (entity?.highlights || []).filter(Boolean);
  if (!entity || !lang || lang === 'ar') return base;
  const localized = entity.translations?.[lang]?.highlights;
  if (Array.isArray(localized) && localized.length > 0) return localized;
  if (lang !== 'en') {
    const enFallback = entity.translations?.en?.highlights;
    if (Array.isArray(enFallback) && enFallback.length > 0) return enFallback;
  }
  return base;
}

export function getLocalizedLocation(
  entity: TranslatableEntityShape | undefined | null,
  lang: string
): { city: string; primarySite: string } {
  const baseCity = entity?.location?.city || '';
  const baseSite = entity?.location?.primarySite || '';
  if (!entity || !lang || lang === 'ar') {
    return { city: baseCity, primarySite: baseSite };
  }
  const entry = entity.translations?.[lang];
  const enEntry = entity.translations?.en;
  return {
    city: entry?.locationCity?.trim() || (lang !== 'en' ? enEntry?.locationCity?.trim() : '') || baseCity,
    primarySite: entry?.locationSite?.trim() || (lang !== 'en' ? enEntry?.locationSite?.trim() : '') || baseSite
  };
}
