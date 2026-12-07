import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import process from 'node:process';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  calculateCustomerFeeAndTax,
  computeAuthoritativeBookingBreakdown,
  evaluateCancellationRefund,
  findActiveSeasonalDiscount,
  findNearestAvailableDate,
  isSlotOperatingOnDate,
  PROMO_CODE_CATALOG,
  resolveDefaultBookingMode,
  resolvePrivateMaxPax,
  supportsPerPersonOption,
  supportsPrivateGroupOption,
  validatePromoCodeForBooking,
  type PlatformFeeTaxConfig
} from './src/utils/bookingPricing';
import type { Activity } from './src/types/activity';
import type { ResourceMaintenanceBlock, SelectedPaidAddonItem } from './src/types/finance';
import type {
  ActivityTranslationRecord,
  TranslatedActivityFields,
  TranslatedLanguageCode,
  TranslationEntityType
} from './src/types/translations';

interface TranslateItem {
  key: string;
  text: string;
}

interface TranslateRequestBody {
  items?: TranslateItem[];
  sourceLang?: string;
  targetLang?: string;
  targetLangs?: string[];
}

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';
const TRANSLATION_API_ENABLED = process.env.TRANSLATION_API_ENABLED === 'true';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_DIR = path.join(DATA_DIR, 'stores');
const ACTIVITIES_DB_FILE = path.join(DATA_DIR, 'activities.json');
const TRIPS_DB_FILE = path.join(DATA_DIR, 'trips.json');
const ACTIVITY_TRANSLATIONS_DB_FILE = path.join(DATA_DIR, 'activity_translations.json');
const TRANSLATE_CACHE_DB_FILE = path.join(DATA_DIR, 'translate_cache.json');
const WAYPOINTS_BANK_DB_FILE = path.join(DATA_DIR, 'waypoints_bank.json');
const PRICING_SETTINGS_DB_FILE = path.join(DATA_DIR, 'pricing_settings.json');
const AUTH_USERS_DB_FILE = path.join(DATA_DIR, 'auth_users.json');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

const AUTH_TOKEN_SECRET =
  process.env.AUTH_TOKEN_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

const ALLOWED_STORE_DOMAINS = new Set<string>([
  'bookings_activities',
  'bookings_trips',
  'in_trip_requests',
  'logistics_vehicles',
  'finance_state',
  'equipments',
  'person_profiles',
  'bilateral_ledger',
  'reviews',
  'driver_missions',
  'maintenance_blocks',
  'audit_logs',
  'master_reference',
  'user_permissions',
  'partner_documents',
  'partner_request_decisions',
  'trip_cost_records',
  'owner_themes',
  'owner_site_settings',
  'owner_custom_templates',
  'subscriber_resale_markups',
  'activity_collections',
  'tour_packages',
  'partner_role_types',
  'master_documents_catalog',
  'about_zanoza',
  'pricing_properties',
  'master_addons',
  'user_favorites',
  'support_inquiries',
  'creation_editor_presets',
  'pricing_settings',
  'coordinator_dispatches',
  'partner_penalties',
  'coordinator_notifications'
]);

type ServerUserRoleKey =
  | 'platform_admin'
  | 'subscriber_owner'
  | 'trip_coordinator'
  | 'employee'
  | 'driver'
  | 'tour_guide'
  | 'delegate'
  | 'equipment_owner'
  | 'bazaar_owner'
  | 'customer';

interface StoredAuthUser {
  id: string;
  name: string;
  email: string;
  companyName: string;
  phone: string;
  role: string;
  roleKey: ServerUserRoleKey;
  tier: string;
  avatarColor: string;
  initials: string;
  avatarInitials: string;
  parentSubscriberId?: string;
  payoutDetails?: {
    method: 'instapay' | 'vodafone_cash' | 'bank_transfer' | 'cash';
    accountRef: string;
  };
  defaultServicePriceEGP?: number;
  nationality?: string;
  preferredLanguage?: string;
  customerScope?: 'platform' | 'company';
  registeredCompanyId?: string;
  registeredCompanyName?: string;
  registrationSource?: 'platform_signup' | 'company_page' | 'booking_clerk';
  partnerVerificationStatus?: 'pending_review' | 'verified' | 'rejected';
  partnerRoleTypeIds?: string[];
  partnerOnboardingFields?: Record<string, string>;
  partnerInviteRef?: string;
  passwordHash: string;
  createdAt: string;
}

interface AuthTokenPayload {
  uid: string;
  roleKey: ServerUserRoleKey;
  name: string;
  email: string;
  companyName: string;
  phone: string;
  exp: number;
}

interface StoredActivityRecord {
  id: string;
  name?: string;
  owner?: {
    id?: string;
    name?: string;
    companyName?: string;
    phone?: string;
    tier?: string;
  };
  updatedAt?: string;
  createdAt?: string;
  [key: string]: unknown;
}

let dbWriteQueue: Promise<void> = Promise.resolve();

async function ensureDataDirs(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(STORE_DIR, { recursive: true });
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
}

function resolveStoreFilePath(domain: string): string | null {
  if (!ALLOWED_STORE_DOMAINS.has(domain)) return null;
  const resolved = path.resolve(STORE_DIR, `store_${domain}.json`);
  if (!resolved.startsWith(STORE_DIR + path.sep)) return null;
  return resolved;
}

async function readDomainStore<T = unknown>(domain: string, fallback: T): Promise<T> {
  const filePath = resolveStoreFilePath(domain);
  if (!filePath) return fallback;
  await ensureDataDirs();
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
      return fallback;
    }
    console.error(`Failed to read store ${domain}:`, err);
    return fallback;
  }
}

async function writeDomainStore(domain: string, data: unknown): Promise<void> {
  const filePath = resolveStoreFilePath(domain);
  if (!filePath) throw new Error('Invalid store domain');
  await ensureDataDirs();
  const tmpFile = `${filePath}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmpFile, filePath);
}

function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordScrypt(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  if (!salt || !hexHash) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hexHash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function safeTimingEqualStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function signAuthToken(payload: AuthTokenPayload): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_TOKEN_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyAuthToken(token: string): AuthTokenPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', AUTH_TOKEN_SECRET)
    .update(body)
    .digest('base64url');
  if (!safeTimingEqualStrings(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as AuthTokenPayload;
    if (!parsed || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function readAuthUsersDb(): Promise<StoredAuthUser[]> {
  await ensureDataDirs();
  try {
    const raw = await fs.readFile(AUTH_USERS_DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as StoredAuthUser[]) : [];
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
      return [];
    }
    return [];
  }
}

async function writeAuthUsersDb(users: StoredAuthUser[]): Promise<void> {
  await ensureDataDirs();
  const tmpFile = `${AUTH_USERS_DB_FILE}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(users, null, 2), 'utf8');
  await fs.rename(tmpFile, AUTH_USERS_DB_FILE);
}

function sanitizeAuthUser(u: StoredAuthUser) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    companyName: u.companyName,
    phone: u.phone,
    role: u.role,
    roleKey: u.roleKey,
    tier: u.tier,
    avatarColor: u.avatarColor,
    initials: u.initials,
    avatarInitials: u.avatarInitials,
    nationality: u.nationality,
    preferredLanguage: u.preferredLanguage,
    customerScope: u.customerScope,
    registeredCompanyId: u.registeredCompanyId,
    registeredCompanyName: u.registeredCompanyName,
    registrationSource: u.registrationSource,
    partnerVerificationStatus: u.partnerVerificationStatus,
    partnerRoleTypeIds: u.partnerRoleTypeIds,
    partnerOnboardingFields: u.partnerOnboardingFields,
    partnerInviteRef: u.partnerInviteRef
  };
}

function normalizeCustomerLanguageServer(
  val?: unknown,
  nationality?: string
): 'ar' | 'en' | 'de' | 'ru' {
  const raw = typeof val === 'string' ? val.trim().toLowerCase() : '';
  if (raw === 'ar' || raw === 'de' || raw === 'ru' || raw === 'en') return raw;
  if (nationality && isEgyptianNationalityServer(nationality)) return 'ar';
  return 'en';
}

function sanitizeTranslationsJsonServer(translations: unknown): Record<string, unknown> {
  if (!translations || typeof translations !== 'object' || Array.isArray(translations)) {
    return { en: { name: '', description: '' } };
  }
  const clean: Record<string, unknown> = {};
  for (const [langCode, entry] of Object.entries(translations as Record<string, unknown>)) {
    if (langCode === 'ar') continue; // JSON keeps English by default + on-demand de/ru only
    if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
      clean[langCode] = entry;
    }
  }
  if (!clean.en) {
    clean.en = { name: '', description: '' };
  }
  return clean;
}

function isEgyptianNationalityServer(val?: string): boolean {
  const n = (val || '').trim().toLowerCase();
  return (
    n === 'مصر' ||
    n === 'مصري' ||
    n === 'مصرية' ||
    n === 'جمهورية مصر العربية' ||
    n === 'egypt' ||
    n === 'egyptian' ||
    n === 'eg'
  );
}

function normalizePhoneServer(val: string): string {
  return val.replace(/[^\d+]/g, '').trim();
}

function extractBearerToken(req: express.Request): string {
  const header = req.headers.authorization;
  if (typeof header === 'string' && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return '';
}

async function readActivitiesDb(): Promise<StoredActivityRecord[]> {
  await ensureDataDirs();
  try {
    const raw = await fs.readFile(ACTIVITIES_DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as StoredActivityRecord[]) : [];
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
      return [];
    }
    console.error('Failed to read activities DB:', err);
    return [];
  }
}

async function writeActivitiesDb(activities: StoredActivityRecord[]): Promise<void> {
  await ensureDataDirs();
  const tmpFile = `${ACTIVITIES_DB_FILE}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(activities, null, 2), 'utf8');
  await fs.rename(tmpFile, ACTIVITIES_DB_FILE);
}

function enqueueActivitiesDbMutation<T>(fn: () => Promise<T>): Promise<T> {
  const next = dbWriteQueue.then(fn, fn);
  dbWriteQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

async function readTripsDb(): Promise<StoredActivityRecord[]> {
  await ensureDataDirs();
  try {
    const raw = await fs.readFile(TRIPS_DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as StoredActivityRecord[]) : [];
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
      return [];
    }
    console.error('Failed to read trips DB:', err);
    return [];
  }
}

async function writeTripsDb(trips: StoredActivityRecord[]): Promise<void> {
  await ensureDataDirs();
  const tmpFile = `${TRIPS_DB_FILE}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(trips, null, 2), 'utf8');
  await fs.rename(tmpFile, TRIPS_DB_FILE);
}

function stripEmbeddedTranslationsServer(record: StoredActivityRecord): StoredActivityRecord {
  if (!('translations' in record)) return record;
  const { translations: _stripped, ...clean } = record;
  return clean as StoredActivityRecord;
}

function normalizeTranslationEntityTypeServer(val: unknown): TranslationEntityType | null {
  if (val === 'activity' || val === 'trip') return val;
  return null;
}

function normalizeTranslationLangStrictServer(val: unknown): TranslatedLanguageCode | null {
  const clean = typeof val === 'string' ? val.trim().toLowerCase() : '';
  if (clean === 'en' || clean === 'de' || clean === 'ru') return clean;
  return null;
}

function sanitizeShortStringServer(val: unknown, maxLen = 4000): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, maxLen) : undefined;
}

function sanitizeStringArrayServer(val: unknown, maxItems = 100, maxLen = 500): string[] | undefined {
  if (!Array.isArray(val)) return undefined;
  const cleaned = val
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
  return cleaned.length > 0 ? cleaned : undefined;
}

function sanitizeTranslatedFieldsServer(raw: unknown): TranslatedActivityFields {
  const src =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};

  const itineraryRaw = Array.isArray(src.itinerary) ? src.itinerary : [];
  const itinerary = itineraryRaw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((wp) => ({
      id: sanitizeShortStringServer(wp.id, 120) || '',
      name: sanitizeShortStringServer(wp.name, 300) || '',
      ...(sanitizeShortStringServer(wp.description, 2000)
        ? { description: sanitizeShortStringServer(wp.description, 2000) }
        : {})
    }))
    .filter((wp) => wp.id && wp.name)
    .slice(0, 60);

  const incSrc =
    src.inclusions && typeof src.inclusions === 'object' && !Array.isArray(src.inclusions)
      ? (src.inclusions as Record<string, unknown>)
      : null;

  const paidAddonsRaw = incSrc && Array.isArray(incSrc.paidAddons) ? incSrc.paidAddons : [];
  const paidAddons = paidAddonsRaw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((ad) => ({
      id: sanitizeShortStringServer(ad.id, 120) || '',
      title: sanitizeShortStringServer(ad.title, 300) || '',
      ...(sanitizeShortStringServer(ad.unitLabel, 120)
        ? { unitLabel: sanitizeShortStringServer(ad.unitLabel, 120) }
        : {})
    }))
    .filter((ad) => ad.id && ad.title)
    .slice(0, 60);

  const inclusionsObj = incSrc
    ? {
        ...(sanitizeStringArrayServer(incSrc.meals) ? { meals: sanitizeStringArrayServer(incSrc.meals) } : {}),
        ...(sanitizeStringArrayServer(incSrc.drinks) ? { drinks: sanitizeStringArrayServer(incSrc.drinks) } : {}),
        ...(sanitizeStringArrayServer(incSrc.equipmentProvided)
          ? { equipmentProvided: sanitizeStringArrayServer(incSrc.equipmentProvided) }
          : {}),
        ...(sanitizeStringArrayServer(incSrc.notIncluded)
          ? { notIncluded: sanitizeStringArrayServer(incSrc.notIncluded) }
          : {}),
        ...(paidAddons.length > 0 ? { paidAddons } : {})
      }
    : undefined;

  const safSrc =
    src.safetyRules && typeof src.safetyRules === 'object' && !Array.isArray(src.safetyRules)
      ? (src.safetyRules as Record<string, unknown>)
      : null;

  const safetyObj = safSrc
    ? {
        ...(sanitizeStringArrayServer(safSrc.clientPrerequisites)
          ? { clientPrerequisites: sanitizeStringArrayServer(safSrc.clientPrerequisites) }
          : {}),
        ...(sanitizeShortStringServer(safSrc.attireGearNotes, 1500)
          ? { attireGearNotes: sanitizeShortStringServer(safSrc.attireGearNotes, 1500) }
          : {}),
        ...(sanitizeShortStringServer(safSrc.safetyInstructions, 2500)
          ? { safetyInstructions: sanitizeShortStringServer(safSrc.safetyInstructions, 2500) }
          : {}),
        ...(sanitizeShortStringServer(safSrc.insuranceCoverage, 1500)
          ? { insuranceCoverage: sanitizeShortStringServer(safSrc.insuranceCoverage, 1500) }
          : {}),
        ...(sanitizeShortStringServer(safSrc.additionalNotes, 1500)
          ? { additionalNotes: sanitizeShortStringServer(safSrc.additionalNotes, 1500) }
          : {})
      }
    : undefined;

  const polSrc =
    src.cancellationPolicy &&
    typeof src.cancellationPolicy === 'object' &&
    !Array.isArray(src.cancellationPolicy)
      ? (src.cancellationPolicy as Record<string, unknown>)
      : null;

  const policyObj = polSrc
    ? {
        ...(sanitizeShortStringServer(polSrc.name, 400)
          ? { name: sanitizeShortStringServer(polSrc.name, 400) }
          : {}),
        ...(sanitizeShortStringServer(polSrc.customTerms, 2000)
          ? { customTerms: sanitizeShortStringServer(polSrc.customTerms, 2000) }
          : {})
      }
    : undefined;

  const ageSrc =
    src.ageRanges && typeof src.ageRanges === 'object' && !Array.isArray(src.ageRanges)
      ? (src.ageRanges as Record<string, unknown>)
      : null;

  const ageObj = ageSrc
    ? {
        ...(sanitizeShortStringServer(ageSrc.adult, 120)
          ? { adult: sanitizeShortStringServer(ageSrc.adult, 120) }
          : {}),
        ...(sanitizeShortStringServer(ageSrc.child, 120)
          ? { child: sanitizeShortStringServer(ageSrc.child, 120) }
          : {}),
        ...(sanitizeShortStringServer(ageSrc.infant, 120)
          ? { infant: sanitizeShortStringServer(ageSrc.infant, 120) }
          : {})
      }
    : undefined;

  return {
    name: sanitizeShortStringServer(src.name, 400) || '',
    description: sanitizeShortStringServer(src.description, 8000) || '',
    ...(sanitizeShortStringServer(src.summary, 2000)
      ? { summary: sanitizeShortStringServer(src.summary, 2000) }
      : {}),
    ...(sanitizeStringArrayServer(src.highlights)
      ? { highlights: sanitizeStringArrayServer(src.highlights) }
      : {}),
    ...(sanitizeStringArrayServer(src.importantInfo)
      ? { importantInfo: sanitizeStringArrayServer(src.importantInfo) }
      : {}),
    ...(sanitizeStringArrayServer(src.whatToBring)
      ? { whatToBring: sanitizeStringArrayServer(src.whatToBring) }
      : {}),
    ...(sanitizeStringArrayServer(src.notAllowed)
      ? { notAllowed: sanitizeStringArrayServer(src.notAllowed) }
      : {}),
    ...(sanitizeStringArrayServer(src.knowBeforeYouGo)
      ? { knowBeforeYouGo: sanitizeStringArrayServer(src.knowBeforeYouGo) }
      : {}),
    ...(sanitizeStringArrayServer(src.notSuitableFor)
      ? { notSuitableFor: sanitizeStringArrayServer(src.notSuitableFor) }
      : {}),
    ...(sanitizeShortStringServer(src.tripNature, 400)
      ? { tripNature: sanitizeShortStringServer(src.tripNature, 400) }
      : {}),
    ...(sanitizeShortStringServer(src.locationCity, 200)
      ? { locationCity: sanitizeShortStringServer(src.locationCity, 200) }
      : {}),
    ...(sanitizeShortStringServer(src.locationSite, 300)
      ? { locationSite: sanitizeShortStringServer(src.locationSite, 300) }
      : {}),
    ...(itinerary.length > 0 ? { itinerary } : {}),
    ...(inclusionsObj && Object.keys(inclusionsObj).length > 0 ? { inclusions: inclusionsObj } : {}),
    ...(safetyObj && Object.keys(safetyObj).length > 0 ? { safetyRules: safetyObj } : {}),
    ...(policyObj && Object.keys(policyObj).length > 0 ? { cancellationPolicy: policyObj } : {}),
    ...(ageObj && Object.keys(ageObj).length > 0 ? { ageRanges: ageObj } : {})
  };
}

async function readTranslationsDb(): Promise<ActivityTranslationRecord[]> {
  await ensureDataDirs();
  try {
    const raw = await fs.readFile(ACTIVITY_TRANSLATIONS_DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as ActivityTranslationRecord[]) : [];
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
      return [];
    }
    console.error('Failed to read activity_translations DB:', err);
    return [];
  }
}

async function writeTranslationsDb(rows: ActivityTranslationRecord[]): Promise<void> {
  await ensureDataDirs();
  const tmpFile = `${ACTIVITY_TRANSLATIONS_DB_FILE}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(rows, null, 2), 'utf8');
  await fs.rename(tmpFile, ACTIVITY_TRANSLATIONS_DB_FILE);
}

async function deleteTranslationsForEntityServer(
  entityType: TranslationEntityType,
  activityId?: string
): Promise<void> {
  const rows = await readTranslationsDb();
  const nextRows = activityId
    ? rows.filter((r) => !(r.entityType === entityType && r.activityId === activityId))
    : rows.filter((r) => r.entityType !== entityType);
  if (nextRows.length !== rows.length) {
    await writeTranslationsDb(nextRows);
  }
}

async function migrateEmbeddedTranslationsToTable(): Promise<void> {
  await enqueueActivitiesDbMutation(async () => {
    const [activities, trips, existingTranslations] = await Promise.all([
      readActivitiesDb(),
      readTripsDb(),
      readTranslationsDb()
    ]);

    const byKey = new Map<string, ActivityTranslationRecord>();
    for (const row of existingTranslations) {
      if (row && row.id) {
        byKey.set(row.id, row);
      }
    }

    let translationsChanged = false;
    let activitiesChanged = false;
    let tripsChanged = false;
    const nowIso = new Date().toISOString();

    const extractFromList = (
      items: StoredActivityRecord[],
      entityType: TranslationEntityType
    ): { cleaned: StoredActivityRecord[]; changed: boolean } => {
      let didChange = false;
      const cleaned = items.map((item) => {
        const embedded = item.translations as Record<string, unknown> | undefined;
        if (embedded && typeof embedded === 'object' && !Array.isArray(embedded)) {
          for (const [langKey, val] of Object.entries(embedded)) {
            const normLang = normalizeTranslationLangStrictServer(langKey);
            if (!normLang) continue; // never migrate 'ar'
            if (!val || typeof val !== 'object' || Array.isArray(val)) continue;
            const entry = val as Record<string, unknown>;
            const nameVal = sanitizeShortStringServer(entry.name, 400) || '';
            const descVal = sanitizeShortStringServer(entry.description, 8000) || '';
            if (!nameVal && !descVal) continue;
            const rowId = `${entityType}:${item.id}:${normLang}`;
            if (!byKey.has(rowId)) {
              const fields = sanitizeTranslatedFieldsServer({
                name: nameVal,
                description: descVal,
                summary: entry.summary,
                highlights: entry.highlights,
                locationCity: entry.locationCity,
                locationSite: entry.locationSite
              });
              byKey.set(rowId, {
                id: rowId,
                entityType,
                activityId: item.id,
                languageCode: normLang,
                name: fields.name || String(item.name || ''),
                sourceHash: '',
                translatedFields: fields,
                createdAt: nowIso,
                updatedAt: nowIso
              });
              translationsChanged = true;
            }
          }
          didChange = true;
          return stripEmbeddedTranslationsServer(item);
        }
        return item;
      });
      return { cleaned, changed: didChange };
    };

    const actResult = extractFromList(activities, 'activity');
    activitiesChanged = actResult.changed;

    const tripResult = extractFromList(trips, 'trip');
    tripsChanged = tripResult.changed;

    if (translationsChanged) {
      await writeTranslationsDb(Array.from(byKey.values()));
    }
    if (activitiesChanged) {
      await writeActivitiesDb(actResult.cleaned);
    }
    if (tripsChanged) {
      await writeTripsDb(tripResult.cleaned);
    }
  });
}

interface StoredWaypointBankRecord {
  id: string;
  name: string;
  type: 'departure' | 'stopover' | 'sightseeing' | 'return';
  durationMinutes?: number;
  departureTime?: string;
  returnTime?: string;
  description?: string;
  savedAt: number;
}

const MAX_WAYPOINTS_BANK_ITEMS = 10;

function mergeWaypointsLatest10(items: StoredWaypointBankRecord[]): StoredWaypointBankRecord[] {
  const byName = new Map<string, StoredWaypointBankRecord>();
  for (const item of items) {
    const trimmedName = typeof item?.name === 'string' ? item.name.trim() : '';
    if (!trimmedName) continue;
    const key = trimmedName.toLowerCase();
    const candidate: StoredWaypointBankRecord = {
      id: item.id || `wp-${Date.now()}`,
      name: trimmedName,
      type: item.type || 'stopover',
      durationMinutes:
        item.type === 'departure' || item.type === 'return' ? undefined : item.durationMinutes,
      departureTime: item.type === 'departure' ? item.departureTime : undefined,
      returnTime: item.type === 'return' ? item.returnTime : undefined,
      description: item.description || `محطة ${trimmedName}`,
      savedAt: typeof item.savedAt === 'number' && Number.isFinite(item.savedAt) ? item.savedAt : 0,
    };
    const existing = byName.get(key);
    if (!existing || candidate.savedAt >= existing.savedAt) {
      byName.set(key, candidate);
    }
  }
  return Array.from(byName.values())
    .sort((a, b) => b.savedAt - a.savedAt)
    .slice(0, MAX_WAYPOINTS_BANK_ITEMS);
}

async function readWaypointsBankDb(): Promise<StoredWaypointBankRecord[]> {
  await ensureDataDirs();
  try {
    const raw = await fs.readFile(WAYPOINTS_BANK_DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? mergeWaypointsLatest10(parsed as StoredWaypointBankRecord[])
      : [];
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
      return [];
    }
    console.error('Failed to read waypoints bank DB:', err);
    return [];
  }
}

async function writeWaypointsBankDb(waypoints: StoredWaypointBankRecord[]): Promise<StoredWaypointBankRecord[]> {
  await ensureDataDirs();
  const latest10 = mergeWaypointsLatest10(waypoints);
  const tmpFile = `${WAYPOINTS_BANK_DB_FILE}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(latest10, null, 2), 'utf8');
  await fs.rename(tmpFile, WAYPOINTS_BANK_DB_FILE);
  return latest10;
}

async function upsertActivityItineraryIntoWaypointsBank(activity: StoredActivityRecord): Promise<void> {
  const loc = activity.location as { itinerary?: StoredWaypointBankRecord[] } | undefined;
  const itinerary = Array.isArray(loc?.itinerary) ? loc.itinerary : [];
  if (itinerary.length === 0) return;
  const existing = await readWaypointsBankDb();
  const baseTime = Date.now();
  const incoming: StoredWaypointBankRecord[] = itinerary
    .filter((wp) => wp && typeof wp.name === 'string' && wp.name.trim())
    .map((wp, idx) => ({
      ...wp,
      savedAt: typeof wp.savedAt === 'number' ? wp.savedAt : baseTime + idx,
    }));
  if (incoming.length > 0) {
    await writeWaypointsBankDb([...existing, ...incoming]);
  }
}

function matchesActivityOwner(
  act: StoredActivityRecord,
  ownerId?: string,
  companyName?: string,
  ownerName?: string
): boolean {
  const o = act.owner;
  if (!o) return false;
  if (ownerId && o.id === ownerId) return true;
  if (companyName && o.companyName === companyName) return true;
  if (ownerName && (o.name === ownerName || o.name?.includes(ownerName))) return true;
  return false;
}

type SupportedLang = string;

const LANG_LABELS: Record<string, string> = {
  ar: 'Arabic',
  en: 'English',
  ru: 'Russian',
  de: 'German',
  fr: 'French',
  it: 'Italian',
  es: 'Spanish',
  tr: 'Turkish',
  nl: 'Dutch',
  pl: 'Polish',
  cs: 'Czech',
  pt: 'Portuguese',
  zh: 'Chinese',
  ja: 'Japanese',
  ko: 'Korean',
  hi: 'Hindi'
};

let cachedAiClient: GoogleGenAI | null = null;
let cachedAiKey = '';

const MAX_CACHE_ENTRIES = 5000;
const translationCache = new Map<string, string>();
let translateCachePersistTimer: ReturnType<typeof setTimeout> | null = null;

async function loadTranslateCacheFromDisk(): Promise<void> {
  try {
    const raw = await fs.readFile(TRANSLATE_CACHE_DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
        if (typeof v === 'string' && v.trim()) {
          translationCache.set(k, v);
        }
      }
    }
  } catch {
    // Missing or unreadable cache file starts fresh cleanly
  }
}

function schedulePersistTranslateCache(): void {
  if (translateCachePersistTimer) return;
  translateCachePersistTimer = setTimeout(async () => {
    translateCachePersistTimer = null;
    try {
      await ensureDataDirs();
      const obj: Record<string, string> = {};
      translationCache.forEach((v, k) => {
        obj[k] = v;
      });
      const tmpFile = `${TRANSLATE_CACHE_DB_FILE}.${crypto.randomUUID()}.tmp`;
      await fs.writeFile(tmpFile, JSON.stringify(obj), 'utf8');
      await fs.rename(tmpFile, TRANSLATE_CACHE_DB_FILE);
    } catch {
      // Ignore disk cache write errors
    }
  }, 1500);
}

const BATCH_SEPARATOR = '\n[99000]\n';
const BATCH_SEPARATOR_REGEX = /\r?\n?\[\s*99000\s*\]\r?\n?/;

let gtxCooldownUntil = 0;
let clients5CooldownUntil = 0;
let myMemoryCooldownUntil = 0;
let geminiCooldownUntil = 0;
let gtxQueueTail: Promise<void> = Promise.resolve();
let clients5QueueTail: Promise<void> = Promise.resolve();
let lastGtxRequestAt = 0;
let lastClients5RequestAt = 0;
const GTX_MIN_GAP_MS = 450;
const CLIENTS5_MIN_GAP_MS = 350;

function enqueueGtxCall<T>(fn: () => Promise<T>, signal?: AbortSignal): Promise<T> {
  const run = async () => {
    if (signal?.aborted) {
      throw new Error('Aborted before GTX call');
    }
    if (Date.now() < gtxCooldownUntil) {
      throw new Error('Google GTX cooldown active');
    }
    const elapsed = Date.now() - lastGtxRequestAt;
    if (elapsed < GTX_MIN_GAP_MS) {
      await new Promise((r) => setTimeout(r, GTX_MIN_GAP_MS - elapsed));
    }
    if (signal?.aborted) {
      throw new Error('Aborted before GTX call');
    }
    lastGtxRequestAt = Date.now();
    return fn();
  };
  const next = gtxQueueTail.then(run, run);
  gtxQueueTail = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

function enqueueClients5Call<T>(fn: () => Promise<T>, signal?: AbortSignal): Promise<T> {
  const run = async () => {
    if (signal?.aborted) {
      throw new Error('Aborted before Clients5 call');
    }
    if (Date.now() < clients5CooldownUntil) {
      throw new Error('Clients5 cooldown active');
    }
    const elapsed = Date.now() - lastClients5RequestAt;
    if (elapsed < CLIENTS5_MIN_GAP_MS) {
      await new Promise((r) => setTimeout(r, CLIENTS5_MIN_GAP_MS - elapsed));
    }
    if (signal?.aborted) {
      throw new Error('Aborted before Clients5 call');
    }
    lastClients5RequestAt = Date.now();
    return fn();
  };
  const next = clients5QueueTail.then(run, run);
  clients5QueueTail = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

function packItemsIntoCharBatches(
  items: TranslateItem[],
  maxBatchChars: number
): TranslateItem[][] {
  const batches: TranslateItem[][] = [];
  let current: TranslateItem[] = [];
  let currentLen = 0;

  for (const item of items) {
    const itemLen = item.text.trim().length;
    const sepCost = current.length > 0 ? BATCH_SEPARATOR.length : 0;
    if (current.length > 0 && currentLen + sepCost + itemLen > maxBatchChars) {
      batches.push(current);
      current = [item];
      currentLen = itemLen;
    } else {
      current.push(item);
      currentLen += sepCost + itemLen;
    }
  }
  if (current.length > 0) {
    batches.push(current);
  }
  return batches;
}

function getCachedTranslation(
  sourceLang: SupportedLang,
  targetLang: SupportedLang,
  text: string
): string | undefined {
  const key = `${sourceLang}:${targetLang}:${text}`;
  const hit = translationCache.get(key);
  if (hit !== undefined) {
    // Refresh recency
    translationCache.delete(key);
    translationCache.set(key, hit);
  }
  return hit;
}

function setCachedTranslation(
  sourceLang: SupportedLang,
  targetLang: SupportedLang,
  text: string,
  translated: string
) {
  const key = `${sourceLang}:${targetLang}:${text}`;
  if (translationCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = translationCache.keys().next().value;
    if (oldestKey) translationCache.delete(oldestKey);
  }
  translationCache.set(key, translated);
  schedulePersistTranslateCache();
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  if (!cachedAiClient || cachedAiKey !== apiKey) {
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedAiKey = apiKey;
  }
  return cachedAiClient;
}

function normalizeLang(lang: unknown, fallback: SupportedLang): SupportedLang {
  if (typeof lang === 'string') {
    const cleaned = lang.trim().toLowerCase();
    if (/^[a-z]{2,5}(-[a-z]{2,4})?$/.test(cleaned)) {
      return cleaned;
    }
  }
  return fallback;
}

function combineSignalWithTimeout(parentSignal: AbortSignal | undefined, timeoutMs: number): AbortSignal {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  return parentSignal ? AbortSignal.any([parentSignal, timeoutSignal]) : timeoutSignal;
}

function splitTextIntoChunks(
  text: string,
  maxChunkChars: number,
  maxEncodedChars = 1600
): string[] {
  const fitsLimit = (candidate: string) =>
    candidate.length <= maxChunkChars && encodeURIComponent(candidate).length <= maxEncodedChars;

  if (fitsLimit(text)) return [text];

  const lines = text.split('\n');
  const chunks: string[] = [];
  let buffer = '';

  const pushBuffer = () => {
    if (buffer) {
      chunks.push(buffer);
      buffer = '';
    }
  };

  for (const line of lines) {
    if (!fitsLimit(line)) {
      pushBuffer();
      const words = line.split(/\s+/);
      for (const word of words) {
        if (!word) continue;
        if (!fitsLimit(word)) {
          pushBuffer();
          let sliceStart = 0;
          while (sliceStart < word.length) {
            let sliceEnd = Math.min(word.length, sliceStart + maxChunkChars);
            while (sliceEnd > sliceStart + 1 && !fitsLimit(word.slice(sliceStart, sliceEnd))) {
              sliceEnd = Math.max(sliceStart + 1, Math.floor((sliceStart + sliceEnd) / 2));
            }
            chunks.push(word.slice(sliceStart, sliceEnd));
            sliceStart = sliceEnd;
          }
          continue;
        }
        const candidate = buffer ? `${buffer} ${word}` : word;
        if (!fitsLimit(candidate) && buffer.length > 0) {
          pushBuffer();
          buffer = word;
        } else {
          buffer = candidate;
        }
      }
      pushBuffer();
      continue;
    }

    const candidate = buffer ? `${buffer}\n${line}` : line;
    if (!fitsLimit(candidate) && buffer.length > 0) {
      pushBuffer();
      buffer = line;
    } else {
      buffer = candidate;
    }
  }
  pushBuffer();

  return chunks.length > 0 ? chunks : [text];
}

async function translateBatchWithGemini(
  items: TranslateItem[],
  sourceLang: SupportedLang,
  targetLangs: SupportedLang[],
  timeoutMs = 10000,
  parentSignal?: AbortSignal
): Promise<Record<string, Record<string, string>> | null> {
  const ai = getGeminiClient();
  if (!ai) return null;

  const sourceLabel = LANG_LABELS[sourceLang] || sourceLang.toUpperCase();
  const targetLabels = targetLangs
    .map((l) => `${l} (${LANG_LABELS[l] || l.toUpperCase()})`)
    .join(', ');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onParentAbort = () => controller.abort();
  parentSignal?.addEventListener('abort', onParentAbort, { once: true });

  try {
    if (parentSignal?.aborted) return null;
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: JSON.stringify(items),
      config: {
        abortSignal: controller.signal,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
        systemInstruction:
          `You are a professional tourism and hospitality translator. Translate each item's "text" accurately and naturally from ${sourceLabel} into each requested target language: ${targetLabels}. If an input text is written in another language, detect it and translate it cleanly into each target language. Preserve formatting, line breaks, numbers, currency codes, and brand/place names. Return ONLY valid JSON matching the schema without markdown fences.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            results: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  lang: { type: Type.STRING },
                  translations: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        key: { type: Type.STRING },
                        translated: { type: Type.STRING },
                      },
                      required: ['key', 'translated'],
                    },
                  },
                },
                required: ['lang', 'translations'],
              },
            },
          },
          required: ['results'],
        },
      },
    });

    let rawText = response.text?.trim();
    if (!rawText) return null;

    if (rawText.startsWith('```')) {
      rawText = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    }

    const parsed = JSON.parse(rawText) as {
      results?: Array<{
        lang?: string;
        translations?: Array<{ key?: string; translated?: string }>;
      }>;
    };

    if (!Array.isArray(parsed.results)) return null;

    const byLang: Record<string, Record<string, string>> = {};
    for (const langBlock of parsed.results) {
      const langCode = normalizeLang(langBlock.lang, targetLangs[0]);
      if (!targetLangs.includes(langCode) || !Array.isArray(langBlock.translations)) continue;
      const map: Record<string, string> = {};
      for (const entry of langBlock.translations) {
        if (entry.key && typeof entry.translated === 'string' && entry.translated.trim()) {
          map[entry.key] = entry.translated.trim();
        }
      }
      if (Object.keys(map).length > 0) {
        for (const item of items) {
          if (!map[item.key]) {
            map[item.key] = item.text.trim();
          }
        }
        byLang[langCode] = map;
      }
    }

    return targetLangs.every((l) => Boolean(byLang[l])) ? byLang : null;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
      const retryMatch = /"retryDelay"\s*:\s*"(\d+)s"/i.exec(msg);
      const retrySec = retryMatch ? Math.min(86400, Math.max(60, Number(retryMatch[1]))) : 3600;
      geminiCooldownUntil = Date.now() + retrySec * 1000;
      throw new Error('Gemini quota exhausted');
    }
    throw err;
  } finally {
    clearTimeout(timer);
    parentSignal?.removeEventListener('abort', onParentAbort);
  }
}

async function translateTextChunkWithGoogleGtx(
  text: string,
  sourceLang: string,
  targetLang: string,
  signal?: AbortSignal
): Promise<string> {
  return enqueueGtxCall(async () => {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
      sourceLang
    )}&tl=${encodeURIComponent(targetLang)}&dt=t`;

    const body = new URLSearchParams({ q: text });
    const res = await fetch(url, {
      method: 'POST',
      signal: combineSignalWithTimeout(signal, 5500),
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        'User-Agent': 'Mozilla/5.0',
      },
      body: body.toString(),
    });

    if (res.status === 429 || res.status === 403 || res.status === 503) {
      gtxCooldownUntil = Date.now() + 45_000;
      throw new Error(`Google GTX HTTP ${res.status}`);
    }

    if (!res.ok) {
      throw new Error(`Google GTX HTTP ${res.status}`);
    }

    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('text/html')) {
      gtxCooldownUntil = Date.now() + 45_000;
      throw new Error('Google GTX returned HTML challenge');
    }

    const data = (await res.json()) as unknown;
    if (!Array.isArray(data) || !Array.isArray(data[0])) {
      throw new Error('Unexpected translation response shape');
    }

    const translated = (data[0] as Array<unknown>)
      .map((segment) => (Array.isArray(segment) && typeof segment[0] === 'string' ? segment[0] : ''))
      .join('');

    if (!translated.trim()) {
      throw new Error('Empty translation result');
    }

    return translated;
  }, signal);
}

function resolveEffectiveGtxSource(text: string, sourceLang: SupportedLang): string {
  const hasArabicChars = /[\u0600-\u06FF]/.test(text);
  return (sourceLang === 'en' && hasArabicChars) || (sourceLang === 'ar' && !hasArabicChars)
    ? 'auto'
    : sourceLang;
}

async function translateTextWithGoogleGtx(
  text: string,
  sourceLang: SupportedLang,
  targetLang: SupportedLang,
  signal?: AbortSignal
): Promise<string> {
  if (sourceLang === targetLang) return text;
  const effectiveSource = resolveEffectiveGtxSource(text, sourceLang);
  const chunks = splitTextIntoChunks(text, 2200, 12000);
  const translatedChunks: string[] = [];
  for (const chunk of chunks) {
    translatedChunks.push(
      await translateTextChunkWithGoogleGtx(chunk, effectiveSource, targetLang, signal)
    );
  }
  return translatedChunks.join('\n');
}

async function translateItemsBatchWithGoogleGtx(
  batch: TranslateItem[],
  sourceLang: SupportedLang,
  targetLang: SupportedLang,
  signal?: AbortSignal
): Promise<Record<string, string>> {
  if (batch.length === 0) return {};
  if (batch.length === 1) {
    const single = batch[0];
    const translated = await translateTextWithGoogleGtx(
      single.text.trim(),
      sourceLang,
      targetLang,
      signal
    );
    return { [single.key]: translated };
  }

  const canUseSeparator = batch.every((item) => !item.text.includes('99000'));
  const combined = canUseSeparator ? batch.map((item) => item.text.trim()).join(BATCH_SEPARATOR) : '';

  if (canUseSeparator && combined.length <= 2200) {
    const effectiveSource = resolveEffectiveGtxSource(combined, sourceLang);
    const translatedBatch = await translateTextChunkWithGoogleGtx(
      combined,
      effectiveSource,
      targetLang,
      signal
    );
    const parts = translatedBatch.split(BATCH_SEPARATOR_REGEX).map((p) => p.trim());
    if (parts.length === batch.length && parts.every((p) => p.length > 0)) {
      return Object.fromEntries(batch.map((item, idx) => [item.key, parts[idx]]));
    }
  }

  // Fallback: split batch in half recursively (or sequential single items) so we never burst
  const mid = Math.ceil(batch.length / 2);
  if (mid > 0 && mid < batch.length) {
    const left = await translateItemsBatchWithGoogleGtx(
      batch.slice(0, mid),
      sourceLang,
      targetLang,
      signal
    );
    const right = await translateItemsBatchWithGoogleGtx(
      batch.slice(mid),
      sourceLang,
      targetLang,
      signal
    );
    return { ...left, ...right };
  }

  const out: Record<string, string> = {};
  for (const item of batch) {
    out[item.key] = await translateTextWithGoogleGtx(
      item.text.trim(),
      sourceLang,
      targetLang,
      signal
    );
  }
  return out;
}

async function translateItemsWithGoogleGtx(
  items: TranslateItem[],
  sourceLang: SupportedLang,
  targetLang: SupportedLang,
  signal?: AbortSignal
): Promise<Record<string, string>> {
  if (items.length === 0) return {};
  if (Date.now() < gtxCooldownUntil) {
    throw new Error('Google GTX cooldown active');
  }

  if (sourceLang === 'ar' && targetLang !== 'en') {
    const enMap = await translateItemsWithGoogleGtx(items, 'ar', 'en', signal);
    const pivotItems: TranslateItem[] = items.map((item) => ({
      key: item.key,
      text: enMap[item.key] || item.text.trim()
    }));
    return translateItemsWithGoogleGtx(pivotItems, 'en', targetLang, signal);
  }

  const batches = packItemsIntoCharBatches(items, 2200);
  const result: Record<string, string> = {};
  for (const batch of batches) {
    const partial = await translateItemsBatchWithGoogleGtx(batch, sourceLang, targetLang, signal);
    Object.assign(result, partial);
  }
  return result;
}

async function translateTextChunkWithClients5(
  text: string,
  sourceLang: string,
  targetLang: string,
  signal?: AbortSignal
): Promise<string> {
  return enqueueClients5Call(async () => {
    const url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=${encodeURIComponent(
      sourceLang
    )}&tl=${encodeURIComponent(targetLang)}`;
    const body = new URLSearchParams({ q: text });
    const res = await fetch(url, {
      method: 'POST',
      signal: combineSignalWithTimeout(signal, 5500),
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        'User-Agent': 'Mozilla/5.0',
      },
      body: body.toString(),
    });

    if (res.status === 429 || res.status === 403 || res.status === 503) {
      clients5CooldownUntil = Date.now() + 45_000;
      throw new Error(`Clients5 HTTP ${res.status}`);
    }
    if (!res.ok) {
      throw new Error(`Clients5 HTTP ${res.status}`);
    }

    const data = (await res.json()) as unknown;
    let translated = '';
    if (Array.isArray(data) && typeof data[0] === 'string') {
      translated = data[0];
    } else if (Array.isArray(data) && Array.isArray(data[0]) && typeof data[0][0] === 'string') {
      translated = data[0][0];
    }

    if (!translated.trim()) {
      throw new Error('Empty Clients5 translation result');
    }
    return translated;
  }, signal);
}

async function translateTextWithClients5(
  text: string,
  sourceLang: SupportedLang,
  targetLang: SupportedLang,
  signal?: AbortSignal
): Promise<string> {
  if (sourceLang === targetLang) return text;
  const effectiveSource = resolveEffectiveGtxSource(text, sourceLang);
  const chunks = splitTextIntoChunks(text, 2200, 12000);
  const translatedChunks: string[] = [];
  for (const chunk of chunks) {
    translatedChunks.push(
      await translateTextChunkWithClients5(chunk, effectiveSource, targetLang, signal)
    );
  }
  return translatedChunks.join('\n');
}

async function translateItemsBatchWithClients5(
  batch: TranslateItem[],
  sourceLang: SupportedLang,
  targetLang: SupportedLang,
  signal?: AbortSignal
): Promise<Record<string, string>> {
  if (batch.length === 0) return {};
  if (batch.length === 1) {
    const single = batch[0];
    const translated = await translateTextWithClients5(
      single.text.trim(),
      sourceLang,
      targetLang,
      signal
    );
    return { [single.key]: translated };
  }

  const canUseSeparator = batch.every((item) => !item.text.includes('99000'));
  const combined = canUseSeparator ? batch.map((item) => item.text.trim()).join(BATCH_SEPARATOR) : '';

  if (canUseSeparator && combined.length <= 2200) {
    const effectiveSource = resolveEffectiveGtxSource(combined, sourceLang);
    const translatedBatch = await translateTextChunkWithClients5(
      combined,
      effectiveSource,
      targetLang,
      signal
    );
    const parts = translatedBatch.split(BATCH_SEPARATOR_REGEX).map((p) => p.trim());
    if (parts.length === batch.length && parts.every((p) => p.length > 0)) {
      return Object.fromEntries(batch.map((item, idx) => [item.key, parts[idx]]));
    }
  }

  const mid = Math.ceil(batch.length / 2);
  if (mid > 0 && mid < batch.length) {
    const left = await translateItemsBatchWithClients5(
      batch.slice(0, mid),
      sourceLang,
      targetLang,
      signal
    );
    const right = await translateItemsBatchWithClients5(
      batch.slice(mid),
      sourceLang,
      targetLang,
      signal
    );
    return { ...left, ...right };
  }

  const out: Record<string, string> = {};
  for (const item of batch) {
    out[item.key] = await translateTextWithClients5(
      item.text.trim(),
      sourceLang,
      targetLang,
      signal
    );
  }
  return out;
}

async function translateItemsWithClients5(
  items: TranslateItem[],
  sourceLang: SupportedLang,
  targetLang: SupportedLang,
  signal?: AbortSignal
): Promise<Record<string, string>> {
  if (items.length === 0) return {};
  if (Date.now() < clients5CooldownUntil) {
    throw new Error('Clients5 cooldown active');
  }

  if (sourceLang === 'ar' && targetLang !== 'en') {
    const enMap = await translateItemsWithClients5(items, 'ar', 'en', signal);
    const pivotItems: TranslateItem[] = items.map((item) => ({
      key: item.key,
      text: enMap[item.key] || item.text.trim(),
    }));
    return translateItemsWithClients5(pivotItems, 'en', targetLang, signal);
  }

  const batches = packItemsIntoCharBatches(items, 2200);
  const result: Record<string, string> = {};
  for (const batch of batches) {
    const partial = await translateItemsBatchWithClients5(batch, sourceLang, targetLang, signal);
    Object.assign(result, partial);
  }
  return result;
}

async function translateChunkWithMyMemory(
  text: string,
  sourceLang: SupportedLang,
  targetLang: SupportedLang,
  signal?: AbortSignal
): Promise<string> {
  if (Date.now() < myMemoryCooldownUntil) {
    throw new Error('MyMemory cooldown active');
  }
  const hasArabicChars = /[\u0600-\u06FF]/.test(text);
  const effectiveSource: SupportedLang =
    sourceLang === 'en' && hasArabicChars
      ? 'ar'
      : sourceLang === 'ar' && !hasArabicChars
      ? 'en'
      : sourceLang;

  if (effectiveSource === targetLang) {
    return text;
  }

  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
    text
  )}&langpair=${encodeURIComponent(`${effectiveSource}|${targetLang}`)}`;

  const res = await fetch(url, {
    signal: combineSignalWithTimeout(signal, 2800),
  });
  if (res.status === 429) {
    myMemoryCooldownUntil = Date.now() + 5 * 60_000;
    throw new Error(`MyMemory HTTP ${res.status}`);
  }
  if (!res.ok) {
    throw new Error(`MyMemory HTTP ${res.status}`);
  }

  const data = (await res.json()) as {
    responseData?: { translatedText?: string };
    responseStatus?: number;
  };

  if (typeof data?.responseStatus === 'number' && data.responseStatus !== 200) {
    if (data.responseStatus === 429) {
      myMemoryCooldownUntil = Date.now() + 5 * 60_000;
    }
    throw new Error(`MyMemory status ${data.responseStatus}`);
  }

  const translated = data?.responseData?.translatedText?.trim();
  if (
    !translated ||
    translated.toUpperCase().startsWith('MYMEMORY WARNING:') ||
    translated.toUpperCase().includes('PLEASE SELECT TWO DISTINCT LANGUAGES')
  ) {
    if (translated?.toUpperCase().startsWith('MYMEMORY WARNING:')) {
      myMemoryCooldownUntil = Date.now() + 5 * 60_000;
    }
    throw new Error('Invalid or rate-limited MyMemory response');
  }

  return translated;
}

async function translateTextWithMyMemory(
  text: string,
  sourceLang: SupportedLang,
  targetLang: SupportedLang,
  signal?: AbortSignal
): Promise<string> {
  if (sourceLang === targetLang) return text;
  const chunks = splitTextIntoChunks(text, 420, 1350);
  const translatedChunks: string[] = [];
  for (const chunk of chunks) {
    translatedChunks.push(await translateChunkWithMyMemory(chunk, sourceLang, targetLang, signal));
  }
  return translatedChunks.join('\n');
}

async function translateItemsWithMyMemory(
  items: TranslateItem[],
  sourceLang: SupportedLang,
  targetLang: SupportedLang,
  signal?: AbortSignal
): Promise<Record<string, string>> {
  if (items.length === 0) return {};
  if (Date.now() < myMemoryCooldownUntil) {
    throw new Error('MyMemory cooldown active');
  }

  const batches = packItemsIntoCharBatches(items, 380);
  const out: Record<string, string> = {};
  for (const batch of batches) {
    const canBatch = batch.length > 1 && batch.every((item) => !item.text.includes('99000'));
    if (canBatch) {
      const combined = batch.map((item) => item.text.trim()).join(BATCH_SEPARATOR);
      if (combined.length <= 420 && encodeURIComponent(combined).length <= 1350) {
        const translatedBatch = await translateChunkWithMyMemory(
          combined,
          sourceLang,
          targetLang,
          signal
        );
        const parts = translatedBatch.split(BATCH_SEPARATOR_REGEX).map((p) => p.trim());
        if (parts.length === batch.length && parts.every((p) => p.length > 0)) {
          batch.forEach((item, idx) => {
            out[item.key] = parts[idx];
          });
          continue;
        }
      }
    }
    for (const item of batch) {
      out[item.key] = await translateTextWithMyMemory(
        item.text.trim(),
        sourceLang,
        targetLang,
        signal
      );
    }
  }
  return out;
}

async function startServer() {
  await ensureDataDirs();
  await loadTranslateCacheFromDisk();
  await migrateEmbeddedTranslationsToTable();
  const app = express();
  app.use(express.json({ limit: '25mb' }));
  app.use('/uploads', express.static(UPLOADS_DIR));

  // Upload activity images to persistent disk storage
  app.post('/api/uploads', async (req, res) => {
    try {
      const body = (req.body ?? {}) as { dataUrl?: string; filename?: string };
      const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : '';
      const match = /^data:(image\/(?:png|jpeg|jpg|webp|gif|svg\+xml));base64,(.+)$/i.exec(dataUrl);
      if (!match) {
        res.status(400).json({ error: 'صيغة الصورة غير صالحة للرفع' });
        return;
      }

      const mime = match[1].toLowerCase();
      const base64 = match[2];
      const extMap: Record<string, string> = {
        'image/png': 'png',
        'image/jpeg': 'jpg',
        'image/jpg': 'jpg',
        'image/webp': 'webp',
        'image/gif': 'gif',
        'image/svg+xml': 'svg',
      };
      const ext = extMap[mime] || 'jpg';
      const safeStem = (typeof body.filename === 'string' ? body.filename : 'activity-img')
        .replace(/[^a-zA-Z0-9_-]/g, '')
        .slice(0, 32) || 'activity-img';
      const fileName = `${safeStem}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
      const filePath = path.join(UPLOADS_DIR, fileName);

      await fs.writeFile(filePath, Buffer.from(base64, 'base64'));
      res.status(201).json({ url: `/uploads/${fileName}` });
    } catch (err) {
      console.error('Failed to store uploaded image:', err);
      res.status(500).json({ error: 'تعذر حفظ الصورة على الخادم' });
    }
  });

  // Get activities (optionally filtered per company owner)
  app.get('/api/activities', async (req, res) => {
    try {
      const ownerId = typeof req.query.ownerId === 'string' ? req.query.ownerId.trim() : '';
      const companyName = typeof req.query.companyName === 'string' ? req.query.companyName.trim() : '';
      const ownerName = typeof req.query.ownerName === 'string' ? req.query.ownerName.trim() : '';

      const all = await readActivitiesDb();
      const filtered =
        ownerId || companyName || ownerName
          ? all.filter((act) => matchesActivityOwner(act, ownerId, companyName, ownerName))
          : all;

      res.json({ activities: filtered });
    } catch (err) {
      console.error('GET /api/activities failed:', err);
      res.status(500).json({ error: 'تعذر استرجاع الأنشطة من قاعدة البيانات' });
    }
  });

  // Create or upsert activity in database
  app.post('/api/activities', async (req, res) => {
    try {
      const activity = (req.body?.activity ?? req.body) as StoredActivityRecord | undefined;
      if (!activity || typeof activity !== 'object' || !activity.id) {
        res.status(400).json({ error: 'بيانات النشاط غير مكتملة' });
        return;
      }

      const saved = await enqueueActivitiesDbMutation(async () => {
        const list = await readActivitiesDb();
        const nowIso = new Date().toISOString().split('T')[0];
        const record: StoredActivityRecord = stripEmbeddedTranslationsServer({
          ...activity,
          updatedAt: nowIso,
          createdAt: activity.createdAt || nowIso,
        });
        const idx = list.findIndex((a) => a.id === record.id);
        const nextList =
          idx >= 0
            ? list.map((a, i) => (i === idx ? record : a))
            : [record, ...list];
        await writeActivitiesDb(nextList);
        await upsertActivityItineraryIntoWaypointsBank(record);
        return record;
      });

      res.status(200).json({ activity: saved });
    } catch (err) {
      console.error('POST /api/activities failed:', err);
      res.status(500).json({ error: 'تعذر حفظ النشاط في قاعدة البيانات' });
    }
  });

  app.put('/api/activities/:id', async (req, res) => {
    try {
      const id = req.params.id;
      const activity = (req.body?.activity ?? req.body) as StoredActivityRecord | undefined;
      if (!activity || typeof activity !== 'object') {
        res.status(400).json({ error: 'بيانات النشاط غير صالحة' });
        return;
      }

      const saved = await enqueueActivitiesDbMutation(async () => {
        const list = await readActivitiesDb();
        const nowIso = new Date().toISOString().split('T')[0];
        const record: StoredActivityRecord = stripEmbeddedTranslationsServer({
          ...activity,
          id,
          updatedAt: nowIso,
          createdAt: activity.createdAt || nowIso,
        });
        const idx = list.findIndex((a) => a.id === id);
        const nextList =
          idx >= 0
            ? list.map((a, i) => (i === idx ? record : a))
            : [record, ...list];
        await writeActivitiesDb(nextList);
        await upsertActivityItineraryIntoWaypointsBank(record);
        return record;
      });

      res.status(200).json({ activity: saved });
    } catch (err) {
      console.error('PUT /api/activities/:id failed:', err);
      res.status(500).json({ error: 'تعذر تحديث النشاط في قاعدة البيانات' });
    }
  });

  app.patch('/api/activities/:id', async (req, res) => {
    try {
      const id = req.params.id;
      const updates = (req.body ?? {}) as Partial<StoredActivityRecord>;

      const updated = await enqueueActivitiesDbMutation(async () => {
        const list = await readActivitiesDb();
        const idx = list.findIndex((a) => a.id === id);
        if (idx < 0) return null;
        const nowIso = new Date().toISOString().split('T')[0];
        const nextRecord: StoredActivityRecord = stripEmbeddedTranslationsServer({
          ...list[idx],
          ...updates,
          id,
          updatedAt: nowIso,
        });
        const nextList = list.map((a, i) => (i === idx ? nextRecord : a));
        await writeActivitiesDb(nextList);
        return nextRecord;
      });

      if (!updated) {
        res.status(404).json({ error: 'النشاط غير موجود في قاعدة البيانات' });
        return;
      }
      res.json({ activity: updated });
    } catch (err) {
      console.error('PATCH /api/activities/:id failed:', err);
      res.status(500).json({ error: 'تعذر تحديث النشاط' });
    }
  });

  app.delete('/api/activities', async (_req, res) => {
    try {
      await enqueueActivitiesDbMutation(async () => {
        await writeActivitiesDb([]);
        await deleteTranslationsForEntityServer('activity');
      });
      res.json({ cleared: true });
    } catch (err) {
      console.error('DELETE /api/activities failed:', err);
      res.status(500).json({ error: 'تعذر تصفير سجل الأنشطة' });
    }
  });

  app.delete('/api/activities/:id', async (req, res) => {
    try {
      const id = req.params.id;
      await enqueueActivitiesDbMutation(async () => {
        const list = await readActivitiesDb();
        const nextList = list.filter((a) => a.id !== id);
        if (nextList.length !== list.length) {
          await writeActivitiesDb(nextList);
        }
        await deleteTranslationsForEntityServer('activity', id);
      });
      res.json({ deletedId: id });
    } catch (err) {
      console.error('DELETE /api/activities/:id failed:', err);
      res.status(500).json({ error: 'تعذر حذف النشاط من قاعدة البيانات' });
    }
  });

  // Independent Trips Database API (/api/trips)
  app.get('/api/trips', async (req, res) => {
    try {
      const ownerId = typeof req.query.ownerId === 'string' ? req.query.ownerId.trim() : '';
      const companyName = typeof req.query.companyName === 'string' ? req.query.companyName.trim() : '';
      const ownerName = typeof req.query.ownerName === 'string' ? req.query.ownerName.trim() : '';
      const all = await readTripsDb();
      const filtered =
        ownerId || companyName || ownerName
          ? all.filter((trp) => matchesActivityOwner(trp, ownerId, companyName, ownerName))
          : all;
      res.json({ trips: filtered });
    } catch (err) {
      console.error('GET /api/trips failed:', err);
      res.status(500).json({ error: 'تعذر استرجاع الرحلات من قاعدة البيانات' });
    }
  });

  app.post('/api/trips', async (req, res) => {
    try {
      const trip = (req.body?.trip ?? req.body) as StoredActivityRecord | undefined;
      if (!trip || typeof trip !== 'object' || !trip.id) {
        res.status(400).json({ error: 'بيانات الرحلة غير مكتملة' });
        return;
      }

      const saved = await enqueueActivitiesDbMutation(async () => {
        const list = await readTripsDb();
        const nowIso = new Date().toISOString().split('T')[0];
        const record: StoredActivityRecord = stripEmbeddedTranslationsServer({
          ...trip,
          updatedAt: nowIso,
          createdAt: trip.createdAt || nowIso,
        });
        const idx = list.findIndex((t) => t.id === record.id);
        const nextList =
          idx >= 0
            ? list.map((t, i) => (i === idx ? record : t))
            : [record, ...list];
        await writeTripsDb(nextList);
        await upsertActivityItineraryIntoWaypointsBank(record);
        return record;
      });

      res.status(200).json({ trip: saved });
    } catch (err) {
      console.error('POST /api/trips failed:', err);
      res.status(500).json({ error: 'تعذر حفظ الرحلة في قاعدة البيانات' });
    }
  });

  app.put('/api/trips/:id', async (req, res) => {
    try {
      const id = req.params.id;
      const trip = (req.body?.trip ?? req.body) as StoredActivityRecord | undefined;
      if (!trip || typeof trip !== 'object') {
        res.status(400).json({ error: 'بيانات الرحلة غير صالحة' });
        return;
      }

      const saved = await enqueueActivitiesDbMutation(async () => {
        const list = await readTripsDb();
        const nowIso = new Date().toISOString().split('T')[0];
        const record: StoredActivityRecord = stripEmbeddedTranslationsServer({
          ...trip,
          id,
          updatedAt: nowIso,
          createdAt: trip.createdAt || nowIso,
        });
        const idx = list.findIndex((t) => t.id === id);
        const nextList =
          idx >= 0
            ? list.map((t, i) => (i === idx ? record : t))
            : [record, ...list];
        await writeTripsDb(nextList);
        await upsertActivityItineraryIntoWaypointsBank(record);
        return record;
      });

      res.status(200).json({ trip: saved });
    } catch (err) {
      console.error('PUT /api/trips/:id failed:', err);
      res.status(500).json({ error: 'تعذر تحديث الرحلة في قاعدة البيانات' });
    }
  });

  app.patch('/api/trips/:id', async (req, res) => {
    try {
      const id = req.params.id;
      const updates = (req.body ?? {}) as Partial<StoredActivityRecord>;

      const updated = await enqueueActivitiesDbMutation(async () => {
        const list = await readTripsDb();
        const idx = list.findIndex((t) => t.id === id);
        if (idx < 0) return null;
        const nowIso = new Date().toISOString().split('T')[0];
        const nextRecord: StoredActivityRecord = stripEmbeddedTranslationsServer({
          ...list[idx],
          ...updates,
          id,
          updatedAt: nowIso,
        });
        const nextList = list.map((t, i) => (i === idx ? nextRecord : t));
        await writeTripsDb(nextList);
        return nextRecord;
      });

      if (!updated) {
        res.status(404).json({ error: 'الرحلة غير موجودة في قاعدة البيانات' });
        return;
      }
      res.json({ trip: updated });
    } catch (err) {
      console.error('PATCH /api/trips/:id failed:', err);
      res.status(500).json({ error: 'تعذر تحديث الرحلة' });
    }
  });

  app.delete('/api/trips', async (_req, res) => {
    try {
      await enqueueActivitiesDbMutation(async () => {
        await writeTripsDb([]);
        await deleteTranslationsForEntityServer('trip');
      });
      res.json({ cleared: true });
    } catch (err) {
      console.error('DELETE /api/trips failed:', err);
      res.status(500).json({ error: 'تعذر تصفير سجل الرحلات' });
    }
  });

  app.delete('/api/trips/:id', async (req, res) => {
    try {
      const id = req.params.id;
      await enqueueActivitiesDbMutation(async () => {
        const list = await readTripsDb();
        const nextList = list.filter((t) => t.id !== id);
        if (nextList.length !== list.length) {
          await writeTripsDb(nextList);
        }
        await deleteTranslationsForEntityServer('trip', id);
      });
      res.json({ deletedId: id });
    } catch (err) {
      console.error('DELETE /api/trips/:id failed:', err);
      res.status(500).json({ error: 'تعذر حذف الرحلة من قاعدة البيانات' });
    }
  });

  // Separate Activity & Trip Translations Table API (/api/translations)
  app.get('/api/translations', async (req, res) => {
    try {
      const langParam = typeof req.query.lang === 'string' ? req.query.lang.trim() : '';
      const entityTypeParam =
        typeof req.query.entityType === 'string' ? req.query.entityType.trim() : '';
      const activityIdParam =
        typeof req.query.activityId === 'string' ? req.query.activityId.trim() : '';

      const langFilter = langParam ? normalizeTranslationLangStrictServer(langParam) : null;
      if (langParam && !langFilter) {
        res.status(400).json({ error: 'كود اللغة غير صالح (en | de | ru فقط)' });
        return;
      }

      const entityTypeFilter = entityTypeParam
        ? normalizeTranslationEntityTypeServer(entityTypeParam)
        : null;
      if (entityTypeParam && !entityTypeFilter) {
        res.status(400).json({ error: 'نوع الكيان غير صالح (activity | trip)' });
        return;
      }

      const all = await readTranslationsDb();
      const filtered = all.filter((row) => {
        if (langFilter && row.languageCode !== langFilter) return false;
        if (entityTypeFilter && row.entityType !== entityTypeFilter) return false;
        if (activityIdParam && row.activityId !== activityIdParam) return false;
        return true;
      });

      res.json({ translations: filtered });
    } catch (err) {
      console.error('GET /api/translations failed:', err);
      res.status(500).json({ error: 'تعذر استرجاع جدول الترجمات' });
    }
  });

  app.put('/api/translations/upsert', async (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const entityType = normalizeTranslationEntityTypeServer(body.entityType);
      const languageCode = normalizeTranslationLangStrictServer(body.languageCode);
      const activityId = sanitizeShortStringServer(body.activityId, 200);
      const sourceHash = sanitizeShortStringServer(body.sourceHash, 128) || '';

      if (!entityType || !languageCode || !activityId) {
        res.status(400).json({
          error: 'حقول entityType و activityId و languageCode (en|de|ru) مطلوبة'
        });
        return;
      }

      if (!body.translatedFields || typeof body.translatedFields !== 'object') {
        res.status(400).json({ error: 'حقل translatedFields مطلوب' });
        return;
      }

      const cleanFields = sanitizeTranslatedFieldsServer(body.translatedFields);
      const topName = sanitizeShortStringServer(body.name, 400) || cleanFields.name || '';

      const saved = await enqueueActivitiesDbMutation(async () => {
        const list = await readTranslationsDb();
        const rowId = `${entityType}:${activityId}:${languageCode}`;
        const nowIso = new Date().toISOString();
        const idx = list.findIndex(
          (r) =>
            r.id === rowId ||
            (r.entityType === entityType &&
              r.activityId === activityId &&
              r.languageCode === languageCode)
        );
        const existing = idx >= 0 ? list[idx] : undefined;
        const record: ActivityTranslationRecord = {
          id: rowId,
          entityType,
          activityId,
          languageCode,
          name: topName,
          sourceHash,
          translatedFields: cleanFields,
          createdAt: existing?.createdAt || nowIso,
          updatedAt: nowIso
        };
        const nextList =
          idx >= 0 ? list.map((r, i) => (i === idx ? record : r)) : [record, ...list];
        await writeTranslationsDb(nextList);
        return record;
      });

      res.status(200).json({ translation: saved });
    } catch (err) {
      console.error('PUT /api/translations/upsert failed:', err);
      res.status(500).json({ error: 'تعذر حفظ سجل الترجمة' });
    }
  });

  app.delete('/api/translations/:entityType/:activityId', async (req, res) => {
    try {
      const entityType = normalizeTranslationEntityTypeServer(req.params.entityType);
      const activityId = sanitizeShortStringServer(req.params.activityId, 200);
      if (!entityType || !activityId) {
        res.status(400).json({ error: 'معرّف الكيان أو النشاط غير صالح' });
        return;
      }
      await enqueueActivitiesDbMutation(async () => {
        await deleteTranslationsForEntityServer(entityType, activityId);
      });
      res.json({ deleted: true, entityType, activityId });
    } catch (err) {
      console.error('DELETE /api/translations/:entityType/:activityId failed:', err);
      res.status(500).json({ error: 'تعذر حذف ترجمات النشاط' });
    }
  });

  // Waypoints Bank API (latest 10 saved waypoints from database)
  app.get('/api/waypoints-bank', async (_req, res) => {
    try {
      const waypoints = await readWaypointsBankDb();
      res.json({ waypoints });
    } catch (err) {
      console.error('GET /api/waypoints-bank failed:', err);
      res.status(500).json({ error: 'تعذر استرجاع بنك المحطات من قاعدة البيانات' });
    }
  });

  app.post('/api/waypoints-bank', async (req, res) => {
    try {
      const rawMany = Array.isArray(req.body?.waypoints)
        ? (req.body.waypoints as StoredWaypointBankRecord[])
        : req.body?.waypoint
        ? [req.body.waypoint as StoredWaypointBankRecord]
        : [];
      const baseTime = Date.now();
      const incoming = rawMany
        .filter((w) => w && typeof w.name === 'string' && w.name.trim())
        .map((w, idx) => ({
          ...w,
          savedAt: typeof w.savedAt === 'number' ? w.savedAt : baseTime + idx,
        }));

      const latest10 = await enqueueActivitiesDbMutation(async () => {
        const existing = await readWaypointsBankDb();
        return writeWaypointsBankDb([...existing, ...incoming]);
      });

      res.json({ waypoints: latest10 });
    } catch (err) {
      console.error('POST /api/waypoints-bank failed:', err);
      res.status(500).json({ error: 'تعذر حفظ المحطة في بنك المحطات' });
    }
  });

  // Central Pricing Tool settings API (Platform Service Fee & Central Tax)
  app.get('/api/pricing-settings', async (_req, res) => {
    try {
      await ensureDataDirs();
      const raw = await fs.readFile(PRICING_SETTINGS_DB_FILE, 'utf8');
      res.json({ settings: JSON.parse(raw) });
    } catch (err: unknown) {
      if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
        res.json({ settings: null });
        return;
      }
      console.error('GET /api/pricing-settings failed:', err);
      res.status(500).json({ error: 'تعذر استرجاع إعدادات التسعير' });
    }
  });

  app.put('/api/pricing-settings', async (req, res) => {
    try {
      const incoming = req.body?.settings ?? req.body;
      if (!incoming || typeof incoming !== 'object') {
        res.status(400).json({ error: 'بيانات إعدادات التسعير غير صالحة' });
        return;
      }
      const saved = await enqueueActivitiesDbMutation(async () => {
        await ensureDataDirs();
        const payload = {
          ...incoming,
          updatedAt: new Date().toISOString(),
        };
        const tmpFile = `${PRICING_SETTINGS_DB_FILE}.${crypto.randomUUID()}.tmp`;
        await fs.writeFile(tmpFile, JSON.stringify(payload, null, 2), 'utf8');
        await fs.rename(tmpFile, PRICING_SETTINGS_DB_FILE);
        return payload;
      });
      res.json({ settings: saved });
    } catch (err) {
      console.error('PUT /api/pricing-settings failed:', err);
      res.status(500).json({ error: 'تعذر حفظ إعدادات التسعير' });
    }
  });

  app.post('/api/translate', async (req, res) => {
    try {
      const body = (req.body ?? {}) as TranslateRequestBody;
      const rawItems = Array.isArray(body.items) ? body.items : [];
      const items = rawItems.filter(
        (item): item is TranslateItem =>
          Boolean(item) &&
          typeof item.key === 'string' &&
          typeof item.text === 'string' &&
          item.text.trim().length > 0
      );

      if (items.length === 0) {
        res.status(400).json({ error: 'لا توجد نصوص صالحة للترجمة' });
        return;
      }

      const sourceLang = normalizeLang(body.sourceLang, 'ar');
      const requestedTargets =
        Array.isArray(body.targetLangs) && body.targetLangs.length > 0
          ? Array.from(new Set(body.targetLangs.map((l) => normalizeLang(l, 'en'))))
          : [normalizeLang(body.targetLang, sourceLang === 'en' ? 'ar' : 'en')];

      const isBatchMode = Array.isArray(body.targetLangs) && body.targetLangs.length > 0;
      const distinctTargets = requestedTargets.filter((l) => l !== sourceLang);

      const buildResponse = (
        translationsByLang: Record<string, Record<string, string>>,
        provider: string
      ) => {
        for (const lang of requestedTargets) {
          if (lang === sourceLang && !translationsByLang[lang]) {
            const passthrough: Record<string, string> = {};
            for (const item of items) {
              passthrough[item.key] = item.text.trim();
            }
            translationsByLang[lang] = passthrough;
          }
        }
        if (isBatchMode) {
          res.json({ translationsByLang, provider });
        } else {
          res.json({ translations: translationsByLang[requestedTargets[0]], provider });
        }
      };

      if (distinctTargets.length === 0) {
        buildResponse({}, 'passthrough');
        return;
      }

      // 0. Check in-memory cache first for instant (<5ms) responses
      const cachedByLang: Record<string, Record<string, string>> = {};
      const uncachedByLang: Record<string, TranslateItem[]> = {};
      let allCached = true;
      for (const targetLang of distinctTargets) {
        cachedByLang[targetLang] = {};
        uncachedByLang[targetLang] = [];
        for (const item of items) {
          const hit = getCachedTranslation(sourceLang, targetLang, item.text.trim());
          if (hit !== undefined) {
            cachedByLang[targetLang][item.key] = hit;
          } else {
            allCached = false;
            uncachedByLang[targetLang].push(item);
          }
        }
      }

      if (allCached) {
        buildResponse(cachedByLang, 'cache');
        return;
      }

      if (!TRANSLATION_API_ENABLED) {
        const pausedByLang: Record<string, Record<string, string>> = {};
        for (const targetLang of distinctTargets) {
          const map: Record<string, string> = { ...(cachedByLang[targetLang] || {}) };
          for (const item of items) {
            if (!map[item.key]) {
              map[item.key] = item.text.trim();
            }
          }
          pausedByLang[targetLang] = map;
        }
        if (isBatchMode) {
          res.json({ translationsByLang: pausedByLang, provider: 'paused', paused: true });
        } else {
          res.json({
            translations: pausedByLang[requestedTargets[0]] || {},
            provider: 'paused',
            paused: true
          });
        }
        return;
      }

      const saveAllToCache = (byLang: Record<string, Record<string, string>>) => {
        for (const targetLang of distinctTargets) {
          const map = byLang[targetLang];
          if (!map) continue;
          for (const item of items) {
            const val = map[item.key];
            if (val) setCachedTranslation(sourceLang, targetLang, item.text.trim(), val);
          }
        }
      };

      const mergeWithCached = (
        freshByLang: Record<string, Record<string, string>>
      ): Record<string, Record<string, string>> => {
        const merged: Record<string, Record<string, string>> = {};
        for (const targetLang of distinctTargets) {
          merged[targetLang] = {
            ...cachedByLang[targetLang],
            ...(freshByLang[targetLang] || {}),
          };
        }
        return merged;
      };

      // 1. Sequential priority fallback across free translators first (so we never
      //    burn Gemini's 20-req/day free quota when GTX/Clients5/MyMemory succeed),
      //    and only fall back to Gemini if all free providers fail or are in cooldown.
      const raceController = new AbortController();

      const runWithProvider = async (
        providerName: string,
        fn: (missing: TranslateItem[], targetLang: string) => Promise<Record<string, string>>
      ): Promise<{ provider: string; byLang: Record<string, Record<string, string>> }> => {
        const entries = await Promise.all(
          distinctTargets.map(async (targetLang) => {
            const missing = uncachedByLang[targetLang];
            if (missing.length === 0) return [targetLang, {}] as const;
            const map = await fn(missing, targetLang);
            return [targetLang, map] as const;
          })
        );
        return { provider: providerName, byLang: mergeWithCached(Object.fromEntries(entries)) };
      };

      const attemptSequence: Array<{
        name: string;
        canRun: () => boolean;
        exec: () => Promise<{ provider: string; byLang: Record<string, Record<string, string>> }>;
      }> = [
        {
          name: 'gtx',
          canRun: () => Date.now() >= gtxCooldownUntil,
          exec: () =>
            runWithProvider('gtx', (missing, targetLang) =>
              translateItemsWithGoogleGtx(missing, sourceLang, targetLang, raceController.signal)
            ),
        },
        {
          name: 'clients5',
          canRun: () => Date.now() >= clients5CooldownUntil,
          exec: () =>
            runWithProvider('clients5', (missing, targetLang) =>
              translateItemsWithClients5(missing, sourceLang, targetLang, raceController.signal)
            ),
        },
        {
          name: 'mymemory',
          canRun: () => Date.now() >= myMemoryCooldownUntil,
          exec: () =>
            runWithProvider('mymemory', (missing, targetLang) =>
              translateItemsWithMyMemory(missing, sourceLang, targetLang, raceController.signal)
            ),
        },
        {
          name: 'gemini',
          canRun: () => Boolean(getGeminiClient()) && Date.now() >= geminiCooldownUntil,
          exec: async () => {
            const geminiByLang = await translateBatchWithGemini(
              items,
              sourceLang,
              distinctTargets,
              10000,
              raceController.signal
            );
            if (!geminiByLang) {
              throw new Error('Gemini returned empty response');
            }
            return { provider: 'gemini', byLang: mergeWithCached(geminiByLang) };
          },
        },
      ];

      let winner: { provider: string; byLang: Record<string, Record<string, string>> } | null =
        null;
      for (const provider of attemptSequence) {
        if (!provider.canRun()) continue;
        try {
          winner = await provider.exec();
          if (winner) break;
        } catch {
          // Try next provider in priority chain cleanly
        }
      }

      if (winner) {
        raceController.abort();
        saveAllToCache(winner.byLang);
        buildResponse(winner.byLang, winner.provider);
        return;
      }

      raceController.abort();
      res.status(503).json({
        error: 'خدمة الترجمة الفورية مزدحمة مؤقتاً، يرجى المحاولة بعد قليل.',
        rateLimited: true,
      });
    } catch (err) {
      console.error('Unexpected /api/translate error:', err);
      res.status(500).json({ error: 'حدث خطأ داخلي أثناء الترجمة.' });
    }
  });

  // --------------------------------------------------------------------------
  // Authentication & Role-Based Session API (/api/auth/*)
  // --------------------------------------------------------------------------
  app.get('/api/auth/status', async (_req, res) => {
    try {
      const envPasscodeConfigured = Boolean(process.env.AUTH_ADMIN_PASSCODE?.trim());
      const users = await readAuthUsersDb();
      const claimedAdmin = users.some((u) => u.roleKey === 'platform_admin' && u.passwordHash);
      res.json({
        adminConfigured: envPasscodeConfigured || claimedAdmin,
        envPasscodeConfigured,
        claimedAdmin,
        accounts: users.map(sanitizeAuthUser)
      });
    } catch (err) {
      console.error('GET /api/auth/status failed:', err);
      res.status(500).json({ error: 'تعذر فحص حالة المصادقة' });
    }
  });

  app.post('/api/auth/bootstrap-admin', async (req, res) => {
    try {
      const envPasscode = process.env.AUTH_ADMIN_PASSCODE?.trim();
      const body = (req.body ?? {}) as {
        name?: string;
        email?: string;
        phone?: string;
        companyName?: string;
        password?: string;
      };
      const password = typeof body.password === 'string' ? body.password : '';
      if (password.length < 6) {
        res.status(400).json({ error: 'كلمة المرور يجب أن لا تقل عن 6 أحرف' });
        return;
      }

      const result = await enqueueActivitiesDbMutation(async () => {
        const users = await readAuthUsersDb();
        const alreadyClaimed = users.some((u) => u.roleKey === 'platform_admin' && u.passwordHash);
        if (envPasscode || alreadyClaimed) {
          return { conflict: true as const };
        }
        const name = (typeof body.name === 'string' && body.name.trim()) || 'أحمد الشناوي';
        const email =
          (typeof body.email === 'string' && body.email.trim().toLowerCase()) ||
          'admin@sanosa.com';
        const phone = (typeof body.phone === 'string' && body.phone.trim()) || '+201099234812';
        const companyName =
          (typeof body.companyName === 'string' && body.companyName.trim()) ||
          'إدارة منصة SanoSa';
        const initials = name.slice(0, 2);

        const adminUser: StoredAuthUser = {
          id: 'user-ahmed',
          name,
          email,
          companyName,
          phone,
          role: 'صاحب الموقع ومزوّد خدمة رئيسي',
          roleKey: 'platform_admin',
          tier: 'إدارة المنصة · الباقة الذهبية',
          avatarColor: 'bg-cyan-600',
          initials,
          avatarInitials: initials,
          passwordHash: hashPasswordScrypt(password),
          createdAt: new Date().toISOString()
        };

        const filtered = users.filter((u) => u.id !== adminUser.id);
        await writeAuthUsersDb([adminUser, ...filtered]);
        return { conflict: false as const, adminUser };
      });

      if (result.conflict) {
        res.status(409).json({ error: 'تم إعداد حساب المسؤول بالفعل' });
        return;
      }

      const token = signAuthToken({
        uid: result.adminUser.id,
        roleKey: result.adminUser.roleKey,
        name: result.adminUser.name,
        email: result.adminUser.email,
        companyName: result.adminUser.companyName,
        phone: result.adminUser.phone,
        exp: Date.now() + 1000 * 60 * 60 * 24
      });

      res.status(201).json({
        token,
        user: sanitizeAuthUser(result.adminUser)
      });
    } catch (err) {
      console.error('POST /api/auth/bootstrap-admin failed:', err);
      res.status(500).json({ error: 'تعذر إعداد حساب المسؤول' });
    }
  });

  app.post('/api/auth/register', async (req, res) => {
    try {
      const body = (req.body ?? {}) as {
        name?: string;
        email?: string;
        phone?: string;
        companyName?: string;
        password?: string;
        roleKey?: ServerUserRoleKey;
        roleLabel?: string;
        nationality?: string;
        preferredLanguage?: string;
        customerScope?: 'platform' | 'company';
        registeredCompanyId?: string;
        registeredCompanyName?: string;
        registrationSource?: 'platform_signup' | 'company_page' | 'booking_clerk';
        partnerVerificationStatus?: 'pending_review' | 'verified' | 'rejected';
        partnerRoleTypeIds?: string[];
        partnerOnboardingFields?: Record<string, string>;
        partnerInviteRef?: string;
        parentSubscriberId?: string;
        payoutDetails?: {
          method?: 'instapay' | 'vodafone_cash' | 'bank_transfer' | 'cash';
          accountRef?: string;
        };
        defaultServicePriceEGP?: number;
      };
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const companyName =
        (typeof body.companyName === 'string' && body.companyName.trim()) || name;
      const password = typeof body.password === 'string' ? body.password : '';
      const requestedRole = body.roleKey;
      const customRoleLabel =
        typeof body.roleLabel === 'string' ? body.roleLabel.trim().slice(0, 80) : '';
      const nationality = typeof body.nationality === 'string' ? body.nationality.trim() : '';
      const preferredLanguage = isEgyptianNationalityServer(nationality)
        ? 'ar'
        : normalizeCustomerLanguageServer(body.preferredLanguage, nationality);
      const customerScope =
        body.customerScope === 'company' ? ('company' as const) : ('platform' as const);
      const registeredCompanyId =
        typeof body.registeredCompanyId === 'string' ? body.registeredCompanyId.trim() : '';
      const registeredCompanyName =
        typeof body.registeredCompanyName === 'string' ? body.registeredCompanyName.trim() : '';
      const registrationSource =
        body.registrationSource === 'company_page' ||
        body.registrationSource === 'booking_clerk'
          ? body.registrationSource
          : ('platform_signup' as const);
      const partnerRoleTypeIds = Array.isArray(body.partnerRoleTypeIds)
        ? body.partnerRoleTypeIds
            .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
            .map((x) => x.trim().slice(0, 80))
            .slice(0, 20)
        : undefined;
      const partnerInviteRef =
        typeof body.partnerInviteRef === 'string' && body.partnerInviteRef.trim()
          ? body.partnerInviteRef.trim().slice(0, 80)
          : undefined;
      const partnerVerificationStatus: 'pending_review' | 'verified' | 'rejected' | undefined =
        body.partnerVerificationStatus === 'pending_review'
          ? 'pending_review'
          : undefined;
      const sanitizedOnboardingFields: Record<string, string> | undefined =
        body.partnerOnboardingFields &&
        typeof body.partnerOnboardingFields === 'object' &&
        !Array.isArray(body.partnerOnboardingFields)
          ? Object.fromEntries(
              Object.entries(body.partnerOnboardingFields)
                .slice(0, 40)
                .map(([k, v]) => [String(k).slice(0, 64), String(v ?? '').trim().slice(0, 200)])
                .filter(([k, v]) => k.length > 0 && v.length > 0)
            )
          : undefined;

      if (!name || !phone || password.length < 6) {
        res.status(400).json({ error: 'يرجى إدخال الاسم ورقم الهاتف وكلمة مرور (6 أحرف على الأقل)' });
        return;
      }

      const allowedSelfRoles: ServerUserRoleKey[] = [
        'subscriber_owner',
        'trip_coordinator',
        'driver',
        'equipment_owner',
        'delegate',
        'tour_guide',
        'bazaar_owner',
        'customer'
      ];
      let assignedRole: ServerUserRoleKey = allowedSelfRoles.includes(
        requestedRole as ServerUserRoleKey
      )
        ? (requestedRole as ServerUserRoleKey)
        : 'subscriber_owner';

      if (requestedRole === 'platform_admin') {
        const callerToken = verifyAuthToken(extractBearerToken(req));
        if (!callerToken || callerToken.roleKey !== 'platform_admin') {
          assignedRole = 'subscriber_owner';
        } else {
          assignedRole = 'platform_admin';
        }
      }

      if (assignedRole === 'customer' && !nationality) {
        res.status(400).json({ error: 'يرجى تحديد الجنسية عند تسجيل حساب العميل لأول مرة' });
        return;
      }
      if (assignedRole === 'customer' && customerScope === 'company' && !registeredCompanyId && !registeredCompanyName) {
        res.status(400).json({ error: 'يرجى تحديد الشركة التابع لها حساب العميل' });
        return;
      }

      const roleDisplayMap: Record<ServerUserRoleKey, string> = {
        platform_admin: 'صاحب الموقع / مدير المنصة',
        subscriber_owner: 'مشترك / صاحب نشاط',
        trip_coordinator: 'منسق الرحلات / الأنشطة',
        employee: 'موظف تشغيل',
        driver: 'سائق / نقل سياحي',
        tour_guide: 'منفّذ / مرشد سياحي',
        delegate: 'مندوب مبيعات وحجز',
        equipment_owner: 'صاحب معدة',
        bazaar_owner: 'صاحب بازار سياحي',
        customer: 'عميل / سائح'
      };

      const colorMap: Record<ServerUserRoleKey, string> = {
        platform_admin: 'bg-cyan-600',
        subscriber_owner: 'bg-amber-600',
        trip_coordinator: 'bg-sky-500',
        employee: 'bg-sky-600',
        driver: 'bg-indigo-600',
        tour_guide: 'bg-violet-600',
        delegate: 'bg-teal-600',
        equipment_owner: 'bg-emerald-600',
        bazaar_owner: 'bg-fuchsia-600',
        customer: 'bg-slate-600'
      };

      const sanitizedParentSubscriberId =
        typeof body.parentSubscriberId === 'string' && body.parentSubscriberId.trim()
          ? body.parentSubscriberId.trim().slice(0, 80)
          : partnerInviteRef;
      const sanitizedPayoutDetails =
        body.payoutDetails && typeof body.payoutDetails.accountRef === 'string' && body.payoutDetails.accountRef.trim()
          ? {
              method: (
                body.payoutDetails.method === 'vodafone_cash' ||
                body.payoutDetails.method === 'bank_transfer' ||
                body.payoutDetails.method === 'cash'
                  ? body.payoutDetails.method
                  : 'instapay'
              ) as 'instapay' | 'vodafone_cash' | 'bank_transfer' | 'cash',
              accountRef: body.payoutDetails.accountRef.trim().slice(0, 120)
            }
          : undefined;
      const sanitizedDefaultServicePriceEGP =
        typeof body.defaultServicePriceEGP === 'number' && Number.isFinite(body.defaultServicePriceEGP) && body.defaultServicePriceEGP > 0
          ? Math.round(body.defaultServicePriceEGP)
          : undefined;

      const created = await enqueueActivitiesDbMutation(async () => {
        const users = await readAuthUsersDb();
        const normPhone = normalizePhoneServer(phone);
        const dup = users.find(
          (u) =>
            (email && u.email.toLowerCase() === email) ||
            (normPhone && normalizePhoneServer(u.phone) === normPhone)
        );
        if (dup) return { duplicate: true as const };

        const initials = name.slice(0, 2);
        const newUser: StoredAuthUser = {
          id: `usr-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
          name,
          email: email || `${normPhone || Date.now()}@sanosa.local`,
          companyName:
            assignedRole === 'customer' && customerScope === 'company'
              ? registeredCompanyName || companyName
              : companyName,
          phone,
          role: customRoleLabel || roleDisplayMap[assignedRole],
          roleKey: assignedRole,
          tier:
            assignedRole === 'customer'
              ? 'عضو عملاء'
              : partnerVerificationStatus === 'pending_review'
                ? 'شريك قيد المراجعة'
                : 'حساب موثّق',
          avatarColor: colorMap[assignedRole],
          initials,
          avatarInitials: initials,
          ...(assignedRole === 'customer'
            ? {
                nationality,
                preferredLanguage,
                customerScope,
                registeredCompanyId: customerScope === 'company' ? registeredCompanyId || undefined : undefined,
                registeredCompanyName: customerScope === 'company' ? registeredCompanyName || undefined : undefined,
                registrationSource: customerScope === 'company' ? registrationSource : 'platform_signup'
              }
            : {
                parentSubscriberId: sanitizedParentSubscriberId,
                payoutDetails: sanitizedPayoutDetails,
                defaultServicePriceEGP: sanitizedDefaultServicePriceEGP,
                partnerVerificationStatus,
                partnerRoleTypeIds,
                partnerOnboardingFields: sanitizedOnboardingFields,
                partnerInviteRef
              }),
          passwordHash: hashPasswordScrypt(password),
          createdAt: new Date().toISOString()
        };

        await writeAuthUsersDb([...users, newUser]);
        return { duplicate: false as const, newUser };
      });

      if (created.duplicate) {
        res.status(409).json({ error: 'يوجد حساب مسجل مسبقاً بنفس البريد الإلكتروني أو رقم الهاتف' });
        return;
      }

      const token = signAuthToken({
        uid: created.newUser.id,
        roleKey: created.newUser.roleKey,
        name: created.newUser.name,
        email: created.newUser.email,
        companyName: created.newUser.companyName,
        phone: created.newUser.phone,
        exp: Date.now() + 1000 * 60 * 60 * 24
      });

      res.status(201).json({
        token,
        user: sanitizeAuthUser(created.newUser)
      });
    } catch (err) {
      console.error('POST /api/auth/register failed:', err);
      res.status(500).json({ error: 'تعذر إنشاء الحساب' });
    }
  });

  app.patch('/api/auth/partner-verification', async (req, res) => {
    try {
      const caller = verifyAuthToken(extractBearerToken(req));
      if (!caller || caller.roleKey !== 'platform_admin') {
        res.status(403).json({ error: 'يتطلب هذا الإجراء صلاحية مدير المنصة' });
        return;
      }
      const body = (req.body ?? {}) as {
        userId?: string;
        status?: 'pending_review' | 'verified' | 'rejected';
      };
      const targetUserId = typeof body.userId === 'string' ? body.userId.trim() : '';
      const nextStatus =
        body.status === 'verified' || body.status === 'rejected' || body.status === 'pending_review'
          ? body.status
          : null;
      if (!targetUserId || !nextStatus) {
        res.status(400).json({ error: 'بيانات تحديث حالة التوثيق غير مكتملة' });
        return;
      }

      const updatedUser = await enqueueActivitiesDbMutation(async () => {
        const users = await readAuthUsersDb();
        const idx = users.findIndex((u) => u.id === targetUserId);
        if (idx === -1) return null;
        const target = users[idx];
        const next: StoredAuthUser = {
          ...target,
          partnerVerificationStatus: nextStatus,
          tier: nextStatus === 'verified' ? 'شريك موثّق ومعتمد' : nextStatus === 'rejected' ? 'يتطلب تحديث المستندات' : 'شريك قيد المراجعة'
        };
        const nextUsers = [...users];
        nextUsers[idx] = next;
        await writeAuthUsersDb(nextUsers);
        return sanitizeAuthUser(next);
      });

      if (!updatedUser) {
        res.json({ updated: false });
        return;
      }
      res.json({ updated: true, user: updatedUser });
    } catch (err) {
      console.error('PATCH /api/auth/partner-verification failed:', err);
      res.status(500).json({ error: 'تعذر تحديث حالة توثيق الشريك' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const body = (req.body ?? {}) as { identifier?: string; password?: string };
      const identifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      if (!identifier || !password) {
        res.status(400).json({ error: 'يرجى إدخال البريد أو الهاتف وكلمة المرور' });
        return;
      }

      const envPasscode = process.env.AUTH_ADMIN_PASSCODE?.trim();
      const users = await readAuthUsersDb();
      const normId = identifier.toLowerCase();
      const normPhone = normalizePhoneServer(identifier);

      if (
        envPasscode &&
        (normId === 'admin' ||
          normId === 'ahmed.shennawy@sanosa.com' ||
          normId === 'ahmed.shennawy@zanoza.com' ||
          normPhone === '201099234812') &&
        safeTimingEqualStrings(password, envPasscode)
      ) {
        const adminUser = users.find((u) => u.roleKey === 'platform_admin') || {
          id: 'user-ahmed',
          name: 'أحمد الشناوي',
          email: 'ahmed.shennawy@sanosa.com',
          companyName: 'الشناوي مارين لليخوت والرحلات البحرية',
          phone: '+201099234812',
          role: 'صاحب الموقع ومزوّد خدمة رئيسي',
          roleKey: 'platform_admin' as const,
          tier: 'إدارة المنصة · الباقة الذهبية',
          avatarColor: 'bg-cyan-600',
          initials: 'أش',
          avatarInitials: 'أش',
          passwordHash: '',
          createdAt: ''
        };
        const token = signAuthToken({
          uid: adminUser.id,
          roleKey: 'platform_admin',
          name: adminUser.name,
          email: adminUser.email,
          companyName: adminUser.companyName,
          phone: adminUser.phone,
          exp: Date.now() + 1000 * 60 * 60 * 24
        });
        res.json({ token, user: sanitizeAuthUser(adminUser) });
        return;
      }

      const found = users.find(
        (u) =>
          u.email.toLowerCase() === normId ||
          (normPhone && normalizePhoneServer(u.phone) === normPhone)
      );

      if (!found || !verifyPasswordScrypt(password, found.passwordHash)) {
        res.status(401).json({ error: 'بيانات الدخول غير صحيحة' });
        return;
      }

      const token = signAuthToken({
        uid: found.id,
        roleKey: found.roleKey,
        name: found.name,
        email: found.email,
        companyName: found.companyName,
        phone: found.phone,
        exp: Date.now() + 1000 * 60 * 60 * 24
      });

      res.json({ token, user: sanitizeAuthUser(found) });
    } catch (err) {
      console.error('POST /api/auth/login failed:', err);
      res.status(500).json({ error: 'تعذر تسجيل الدخول' });
    }
  });

  app.get('/api/auth/me', async (req, res) => {
    const payload = verifyAuthToken(extractBearerToken(req));
    if (!payload) {
      res.status(401).json({ error: 'الجلسة غير صالحة أو منتهية' });
      return;
    }
    res.json({ user: payload });
  });

  // --------------------------------------------------------------------------
  // Unified Server Domain Store API (/api/store/:domain)
  // --------------------------------------------------------------------------
  app.get('/api/store/:domain', async (req, res) => {
    const domain = req.params.domain;
    if (!ALLOWED_STORE_DOMAINS.has(domain)) {
      res.status(400).json({ error: 'نطاق بيانات غير صالح' });
      return;
    }
    try {
      const data = await readDomainStore(domain, null);
      res.json({ domain, data });
    } catch (err) {
      console.error(`GET /api/store/${domain} failed:`, err);
      res.status(500).json({ error: 'تعذر قراءة البيانات من الخادم' });
    }
  });

  app.put('/api/store/:domain', async (req, res) => {
    const domain = req.params.domain;
    if (!ALLOWED_STORE_DOMAINS.has(domain)) {
      res.status(400).json({ error: 'نطاق بيانات غير صالح' });
      return;
    }
    try {
      // If admin credential is explicitly enforced via env var, require valid non-customer Bearer token
      const envPasscode = process.env.AUTH_ADMIN_PASSCODE?.trim();
      if (envPasscode) {
        const caller = verifyAuthToken(extractBearerToken(req));
        if (!caller || caller.roleKey === 'customer') {
          res.status(401).json({ error: 'مطلوب تسجيل الدخول بصلاحية تشغيلية لتعديل هذا النطاق' });
          return;
        }
      }

      const incoming = req.body?.data;
      if (incoming === undefined) {
        res.status(400).json({ error: 'الحقل data مطلوب' });
        return;
      }

      await enqueueActivitiesDbMutation(async () => {
        await writeDomainStore(domain, incoming);
      });
      res.json({ domain, saved: true });
    } catch (err) {
      console.error(`PUT /api/store/${domain} failed:`, err);
      res.status(500).json({ error: 'تعذر حفظ البيانات على الخادم' });
    }
  });

  // --------------------------------------------------------------------------
  // Public Customer Storefront, Direct Bookings, Tracking & Reviews (/api/public/*)
  // --------------------------------------------------------------------------
  app.get('/api/public/catalog', async (req, res) => {
    try {
      const [activities, trips, allTranslations, reviews, pricingRaw] = await Promise.all([
        readActivitiesDb(),
        readTripsDb(),
        readTranslationsDb(),
        readDomainStore<Array<Record<string, unknown>>>('reviews', []),
        fs.readFile(PRICING_SETTINGS_DB_FILE, 'utf8').catch(() => 'null')
      ]);

      const customerScope = req.query.customerScope === 'company' ? 'company' : 'platform';
      const companyId = typeof req.query.companyId === 'string' ? req.query.companyId.trim() : '';
      const companyName = typeof req.query.companyName === 'string' ? req.query.companyName.trim() : '';
      const registrationSource =
        req.query.registrationSource === 'booking_clerk' ? 'booking_clerk' : 'company_page';
      const reqLang = normalizeTranslationLangStrictServer(req.query.lang);

      const filterByScopeAndChannel = (item: StoredActivityRecord) => {
        if (!item || (item.status && item.status !== 'published')) return false;
        const ch = item.channels as
          | {
              ownerStorefront?: boolean;
              tourismMarketplace?: boolean;
              mobileApp?: boolean;
              b2cCustomers?: boolean;
            }
          | undefined;
        if (customerScope === 'company') {
          const matchesOwner =
            (companyId && item.owner?.id === companyId) ||
            (companyName && (item.owner?.companyName || '').trim() === companyName);
          if (!matchesOwner) return false;
          if (!ch) return true;
          if (registrationSource === 'booking_clerk') {
            return Boolean(ch.ownerStorefront || ch.b2cCustomers || ch.tourismMarketplace || ch.mobileApp);
          }
          return Boolean(ch.ownerStorefront || ch.b2cCustomers);
        }
        if (!ch) return true;
        return Boolean(ch.tourismMarketplace || ch.mobileApp || ch.b2cCustomers);
      };

      const publishedActivities = activities.filter(filterByScopeAndChannel);
      const publishedTrips = trips.filter(filterByScopeAndChannel);
      const publishedActivityIds = new Set(publishedActivities.map((a) => a.id));
      const publishedTripIds = new Set(publishedTrips.map((t) => t.id));
      const scopedTranslations = allTranslations.filter((row) => {
        const matchesEntity =
          (row.entityType === 'activity' && publishedActivityIds.has(row.activityId)) ||
          (row.entityType === 'trip' && publishedTripIds.has(row.activityId));
        if (!matchesEntity) return false;
        if (reqLang) {
          return row.languageCode === reqLang || row.languageCode === 'en';
        }
        return true;
      });

      res.json({
        activities: publishedActivities,
        trips: publishedTrips,
        translations: scopedTranslations,
        reviews: Array.isArray(reviews) ? reviews : [],
        pricingSettings: JSON.parse(pricingRaw)
      });
    } catch (err) {
      console.error('GET /api/public/catalog failed:', err);
      res.status(500).json({ error: 'تعذر تحميل واجهة المتجر للعملاء' });
    }
  });

  app.post('/api/public/promo/validate', async (req, res) => {
    try {
      const body = (req.body ?? {}) as {
        code?: string;
        tripDate?: string;
        audience?: string;
        payingGuests?: number;
      };
      const dateIso =
        typeof body.tripDate === 'string' && body.tripDate.trim()
          ? body.tripDate.trim()
          : new Date().toISOString().split('T')[0];
      const audience = body.audience === 'foreigner' ? 'foreigner' : 'egyptian';
      const payingGuests = Math.max(1, Math.round(Number(body.payingGuests) || 1));

      const result = validatePromoCodeForBooking({
        code: body.code,
        dateIso,
        audience,
        payingGuests
      });

      if (!result.valid || !result.promo) {
        res.status(400).json({
          valid: false,
          error: result.errorAr || 'كود الخصم غير صالح'
        });
        return;
      }

      res.json({
        valid: true,
        promo: result.promo
      });
    } catch (err) {
      console.error('POST /api/public/promo/validate failed:', err);
      res.status(500).json({ valid: false, error: 'تعذر التحقق من كود الخصم' });
    }
  });

  app.post('/api/public/bookings', async (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
      const customerPhone = typeof body.customerPhone === 'string' ? body.customerPhone.trim() : '';
      const customerNationality =
        typeof body.customerNationality === 'string' ? body.customerNationality.trim() : '';
      const targetTitle = typeof body.activityName === 'string' ? body.activityName.trim() : '';
      const activityId = typeof body.activityId === 'string' ? body.activityId.trim() : '';
      const tripDate = typeof body.tripDate === 'string' ? body.tripDate.trim() : '';
      const slotLabel =
        typeof body.slotLabel === 'string' && body.slotLabel.trim()
          ? body.slotLabel.trim()
          : '09:00 ص';
      const requestedEntityKind = body.entityKind === 'trip' ? 'trip' : 'activity';
      const bookingMode =
        body.bookingMode === 'private_group' ? 'private_group' : 'per_person';
      const promoCode = typeof body.promoCode === 'string' ? body.promoCode.trim() : '';
      const adultsCount = Math.max(0, Math.round(Number(body.adultsCount) || 0));
      const childrenCount = Math.max(0, Math.round(Number(body.childrenCount) || 0));
      const infantsCount = Math.max(0, Math.round(Number(body.infantsCount) || 0));

      if (!customerName || !customerPhone || !targetTitle || !activityId) {
        res.status(400).json({ error: 'يرجى استكمال اسم العميل ورقم الهاتف وتفاصيل النشاط' });
        return;
      }
      if (adultsCount + childrenCount < 1) {
        res.status(400).json({ error: 'يجب أن يشمل الحجز فرداً واحداً على الأقل' });
        return;
      }
      const todayIso = new Date().toISOString().split('T')[0];
      if (!tripDate || tripDate < todayIso) {
        res.status(400).json({ error: 'لا يمكن حجز موعد بتاريخ سابق لليوم' });
        return;
      }

      const paymentMethod =
        body.paymentMethod === 'online_card' ||
        body.paymentMethod === 'cash_on_pickup' ||
        body.paymentMethod === 'deposit'
          ? body.paymentMethod
          : 'cash_on_pickup';

      let cardLast4: string | undefined;
      if (paymentMethod === 'online_card') {
        const cardHolder =
          typeof body.cardHolder === 'string' ? body.cardHolder.trim() : customerName;
        const rawLast4 = typeof body.cardLast4 === 'string' ? body.cardLast4.replace(/[^\d]/g, '') : '';
        if (!cardHolder || rawLast4.length !== 4) {
          res.status(400).json({
            error: 'يرجى استكمال بيانات البطاقة الإلكترونية (الاسم وآخر 4 أرقام وتاريخ الانتهاء) لإتمام الدفع.'
          });
          return;
        }
        cardLast4 = rawLast4;
      }

      const resolvedCustomerType = customerNationality
        ? isEgyptianNationalityServer(customerNationality)
          ? 'egyptian'
          : 'foreigner'
        : body.customerType === 'foreigner'
          ? 'foreigner'
          : 'egyptian';

      const parsedCompoundResale = activityId.includes('::')
        ? (() => {
            const sepIdx = activityId.indexOf('::');
            return {
              subId: activityId.slice(0, sepIdx).trim(),
              actId: activityId.slice(sepIdx + 2).trim()
            };
          })()
        : null;
      const canonicalActivityId = parsedCompoundResale?.actId || activityId;

      const result = await enqueueActivitiesDbMutation(async () => {
        const [allActs, allTrips, actBookings, trpBookings, maintBlocks, resaleMarkupsRaw, pricingRaw] =
          await Promise.all([
            readActivitiesDb(),
            readTripsDb(),
            readDomainStore<Array<Record<string, unknown>>>('bookings_activities', []),
            readDomainStore<Array<Record<string, unknown>>>('bookings_trips', []),
            readDomainStore<ResourceMaintenanceBlock[]>('maintenance_blocks', []),
            readDomainStore<Record<string, Record<string, unknown>>>('subscriber_resale_markups', {}),
            fs.readFile(PRICING_SETTINGS_DB_FILE, 'utf8').catch(() => 'null')
          ]);

        const catalogItem = (
          requestedEntityKind === 'trip'
            ? allTrips.find((t) => t.id === canonicalActivityId) ||
              allActs.find((a) => a.id === canonicalActivityId)
            : allActs.find((a) => a.id === canonicalActivityId) ||
              allTrips.find((t) => t.id === canonicalActivityId)
        ) as unknown as Activity | undefined;

        const safeActList = Array.isArray(actBookings) ? actBookings : [];
        const safeTripList = Array.isArray(trpBookings) ? trpBookings : [];
        const safeBlocks = Array.isArray(maintBlocks) ? maintBlocks : [];

        // Validate operating days, maintenance blocks, and combined capacity when catalog item is found
        if (catalogItem) {
          const slotObj =
            catalogItem.slots?.find((s) => s.timeLabel === slotLabel) || catalogItem.slots?.[0];
          if (slotObj && !isSlotOperatingOnDate(slotObj, tripDate)) {
            return {
              status: 400 as const,
              error: `هذا الموعد لا يعمل يوم ${tripDate}. يرجى اختيار يوم تشغيل متاح.`
            };
          }

          const eqSet = new Set(catalogItem.equipmentIds || []);
          const blocked = safeBlocks.find(
            (blk) =>
              eqSet.has(blk.resourceId) && tripDate >= blk.startDate && tripDate <= blk.endDate
          );
          if (blocked) {
            return {
              status: 400 as const,
              error: `المعدة «${blocked.resourceName}» في صيانة مجدولة بتاريخ ${tripDate}. يرجى اختيار يوم آخر.`
            };
          }

          const maxCap = Math.max(1, slotObj?.maxCapacity || slotObj?.availableCount || 14);
          const bookedActSeats = safeActList
            .filter(
              (b) =>
                String(b.activityId || '') === catalogItem.id &&
                String(b.tripDate || '') === tripDate &&
                String(b.slotLabel || '') === (slotObj?.timeLabel || slotLabel) &&
                b.status !== 'rejected' &&
                b.status !== 'auto_cancelled'
            )
            .reduce((s, b) => s + Number(b.adultsCount || 0) + Number(b.childrenCount || 0), 0);

          const bookedTripSeats = safeTripList
            .filter(
              (tb) =>
                (String(tb.activityId || '') === catalogItem.id ||
                  String(tb.tripTitle || '') === catalogItem.name) &&
                String(tb.departureDate || '') === tripDate &&
                String(tb.departureTime || '') === (slotObj?.timeLabel || slotLabel) &&
                tb.status !== 'cancelled'
            )
            .reduce((s, tb) => s + Number(tb.adultsCount || 0) + Number(tb.childrenCount || 0), 0);

          const remaining = Math.max(0, maxCap - (bookedActSeats + bookedTripSeats));
          const reqSeats = adultsCount + childrenCount;
          if (reqSeats > remaining) {
            return {
              status: 400 as const,
              error: `العدد المطلوب (${reqSeats}) يتجاوز المقاعد المتبقية (${remaining}) لهذا الموعد.`
            };
          }
        }

        const resaleSubId =
          typeof body.resaleSubscriberId === 'string' && body.resaleSubscriberId.trim()
            ? body.resaleSubscriberId.trim()
            : parsedCompoundResale?.subId
              ? parsedCompoundResale.subId
              : body.customerScope === 'company' && typeof body.registeredCompanyId === 'string'
                ? body.registeredCompanyId.trim()
                : '';
        const resaleEntry =
          resaleSubId &&
          catalogItem &&
          resaleMarkupsRaw &&
          typeof resaleMarkupsRaw === 'object'
            ? (resaleMarkupsRaw[`${resaleSubId}::${catalogItem.id}`] as
                | {
                    enabled?: boolean;
                    profitType?: 'fixed' | 'percentage';
                    profitValueEGP?: number;
                    profitValueEUR?: number;
                    customOverrides?: { name?: string };
                  }
                | undefined)
            : undefined;

        const pricedCatalogItem: Activity | undefined = (() => {
          if (!catalogItem || !resaleEntry || !resaleEntry.enabled) return catalogItem;
          const egB2C = catalogItem.pricing?.egyptianB2C;
          const egB2B = catalogItem.pricing?.egyptianB2B;
          const frB2C = catalogItem.pricing?.foreignerB2C;
          const frB2B = catalogItem.pricing?.foreignerB2B;
          const profitType = resaleEntry.profitType === 'percentage' ? 'percentage' : 'fixed';
          const profitValEGP = Math.max(0, Number(resaleEntry.profitValueEGP) || 0);
          const profitValEUR = Math.max(0, Number(resaleEntry.profitValueEUR) || 0);
          const addMarkup = (base: number, val: number) =>
            base <= 0
              ? 0
              : profitType === 'percentage'
                ? Number((base * (1 + val / 100)).toFixed(2))
                : Number((base + val).toFixed(2));

          const baseAdultEGP =
            (egB2B?.adultEGP || 0) > 0 ? Number(egB2B!.adultEGP) : Number(egB2C?.adultEGP || 0);
          const baseChildEGP =
            (egB2B?.childEGP || 0) > 0 ? Number(egB2B!.childEGP) : Number(egB2C?.childEGP || 0);
          const baseInfantEGP =
            (egB2B?.infantEGP || 0) > 0 ? Number(egB2B!.infantEGP) : Number(egB2C?.infantEGP || 0);
          const basePrivEGP =
            (egB2B?.privateTotalEGP || 0) > 0
              ? Number(egB2B!.privateTotalEGP)
              : Number(egB2C?.privateTotalEGP || 0);

          const baseAdultEUR =
            (frB2B?.adultEUR || 0) > 0 ? Number(frB2B!.adultEUR) : Number(frB2C?.adultEUR || 0);
          const baseChildEUR =
            (frB2B?.childEUR || 0) > 0 ? Number(frB2B!.childEUR) : Number(frB2C?.childEUR || 0);
          const baseInfantEUR =
            (frB2B?.infantEUR || 0) > 0 ? Number(frB2B!.infantEUR) : Number(frB2C?.infantEUR || 0);
          const basePrivEUR =
            (frB2B?.privateTotalEUR || 0) > 0
              ? Number(frB2B!.privateTotalEUR)
              : Number(frB2C?.privateTotalEUR || 0);

          return {
            ...catalogItem,
            name: resaleEntry.customOverrides?.name?.trim() || catalogItem.name,
            pricing: {
              ...catalogItem.pricing,
              egyptianB2C: {
                ...egB2C,
                adultEGP: addMarkup(baseAdultEGP, profitValEGP),
                childEGP:
                  baseChildEGP > 0
                    ? addMarkup(
                        baseChildEGP,
                        profitType === 'percentage'
                          ? profitValEGP
                          : Number((profitValEGP * 0.6).toFixed(2))
                      )
                    : 0,
                infantEGP: baseInfantEGP,
                privateTotalEGP:
                  basePrivEGP > 0
                    ? addMarkup(basePrivEGP, profitValEGP)
                    : egB2C?.privateTotalEGP
              },
              foreignerB2C: {
                ...frB2C,
                adultEUR: addMarkup(baseAdultEUR, profitValEUR),
                childEUR:
                  baseChildEUR > 0
                    ? addMarkup(
                        baseChildEUR,
                        profitType === 'percentage'
                          ? profitValEUR
                          : Number((profitValEUR * 0.6).toFixed(2))
                      )
                    : 0,
                infantEUR: baseInfantEUR,
                privateTotalEUR:
                  basePrivEUR > 0
                    ? addMarkup(basePrivEUR, profitValEUR)
                    : frB2C?.privateTotalEUR
              }
            }
          };
        })();

        const pricingSettings = JSON.parse(pricingRaw) as PlatformFeeTaxConfig | null;
        const incomingAddons = Array.isArray(body.selectedPaidAddons)
          ? (body.selectedPaidAddons as SelectedPaidAddonItem[])
          : [];

        const authoritativeBreakdown = pricedCatalogItem
          ? computeAuthoritativeBookingBreakdown({
              item: pricedCatalogItem,
              audience: resolvedCustomerType,
              tripDate,
              adultsCount,
              childrenCount,
              infantsCount,
              bookingMode,
              promoCode,
              selectedAddons: incomingAddons,
              paymentMethod,
              platformSettings: pricingSettings
            })
          : null;

        const finalTotalEGP = authoritativeBreakdown
          ? authoritativeBreakdown.currency === 'EGP'
            ? authoritativeBreakdown.total
            : 0
          : Math.max(0, Number(body.totalPriceEGP) || 0);
        const finalTotalEUR = authoritativeBreakdown
          ? authoritativeBreakdown.currency === 'EUR'
            ? authoritativeBreakdown.total
            : 0
          : Math.max(0, Number(body.totalPriceEUR) || 0);

        const depositEGP = authoritativeBreakdown
          ? authoritativeBreakdown.currency === 'EGP'
            ? authoritativeBreakdown.depositAmount
            : 0
          : paymentMethod === 'deposit'
            ? Math.round(finalTotalEGP * 0.3)
            : paymentMethod === 'online_card'
              ? finalTotalEGP
              : 0;
        const depositEUR = authoritativeBreakdown
          ? authoritativeBreakdown.currency === 'EUR'
            ? authoritativeBreakdown.depositAmount
            : 0
          : paymentMethod === 'deposit'
            ? Number((finalTotalEUR * 0.3).toFixed(2))
            : paymentMethod === 'online_card'
              ? finalTotalEUR
              : 0;

        const remainingEGP = Math.max(0, finalTotalEGP - depositEGP);
        const remainingEUR = Math.max(0, Number((finalTotalEUR - depositEUR).toFixed(2)));
        const promoDiscountEGP =
          authoritativeBreakdown && authoritativeBreakdown.currency === 'EGP'
            ? authoritativeBreakdown.promoSaved
            : 0;
        const promoDiscountEUR =
          authoritativeBreakdown && authoritativeBreakdown.currency === 'EUR'
            ? authoritativeBreakdown.promoSaved
            : 0;

        const paymentStatus =
          paymentMethod === 'online_card'
            ? 'paid'
            : paymentMethod === 'deposit'
              ? 'deposit'
              : 'pending';

        const savedBookingTitle = pricedCatalogItem?.name || targetTitle;
        const savedActivityId = catalogItem?.id || canonicalActivityId;

        const isPackageBooking =
          body.entityKind === 'package' ||
          (typeof body.packageId === 'string' && body.packageId.trim().length > 0);
        const packageId =
          typeof body.packageId === 'string' && body.packageId.trim()
            ? body.packageId.trim()
            : isPackageBooking
              ? canonicalActivityId
              : '';

        if (isPackageBooking) {
          const allPackages = await readDomainStore<
            Array<{
              id: string;
              title: string;
              packagePriceEGP?: number;
              packagePriceEUR?: number;
              sharedTransportVehicle?: string;
              itemIds?: string[];
              customIncludedTitles?: string[];
            }>
          >('tour_packages', []);
          const pkg = allPackages.find((p) => p.id === packageId);
          const unitPkgPrice = pkg
            ? resolvedCustomerType === 'egyptian'
              ? Math.max(0, Number(pkg.packagePriceEGP) || 0)
              : Math.max(0, Number(pkg.packagePriceEUR) || 0)
            : Math.max(
                0,
                resolvedCustomerType === 'egyptian'
                  ? Number(body.unitPackagePriceEGP || body.totalPriceEGP || 0)
                  : Number(body.unitPackagePriceEUR || body.totalPriceEUR || 0)
              );
          const payingPersons = Math.max(1, adultsCount + Math.round(childrenCount * 0.7));
          const pkgSubtotal = Number((unitPkgPrice * payingPersons).toFixed(2));
          const pkgCalc = calculateCustomerFeeAndTax(
            pkgSubtotal,
            pricingSettings,
            resolvedCustomerType === 'egyptian' ? 'EGP' : 'EUR'
          );
          const pkgTotal = pkgCalc.total;
          const pkgTotalEGP = resolvedCustomerType === 'egyptian' ? pkgTotal : 0;
          const pkgTotalEUR = resolvedCustomerType === 'foreigner' ? pkgTotal : 0;
          const pkgDepositEGP =
            paymentMethod === 'deposit'
              ? Math.round(pkgTotalEGP * 0.3)
              : paymentMethod === 'online_card'
                ? pkgTotalEGP
                : 0;
          const pkgDepositEUR =
            paymentMethod === 'deposit'
              ? Number((pkgTotalEUR * 0.3).toFixed(2))
              : paymentMethod === 'online_card'
                ? pkgTotalEUR
                : 0;

          const pkgBookingCode = `PKG-${Math.floor(1000 + Math.random() * 8999)}`;
          const newPackageBooking = {
            id: `pub-pkg-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
            bookingCode: pkgBookingCode,
            activityId: pkg?.id || packageId || canonicalActivityId,
            tripTitle: pkg?.title || targetTitle,
            tripType: 'combo' as const,
            linkedActivities:
              pkg?.customIncludedTitles && pkg.customIncludedTitles.length > 0
                ? pkg.customIncludedTitles
                : pkg?.itemIds && pkg.itemIds.length > 0
                  ? pkg.itemIds
                  : [pkg?.title || targetTitle],
            departureDate: tripDate,
            departureTime: slotLabel,
            customerName,
            customerPhone,
            customerType: resolvedCustomerType,
            adultsCount,
            childrenCount,
            infantsCount,
            totalPriceEGP: pkgTotalEGP,
            totalPriceEUR: pkgTotalEUR,
            paymentMethod,
            paymentStatus,
            bookingMode: 'per_person' as const,
            depositAmountEGP: pkgDepositEGP,
            depositAmountEUR: pkgDepositEUR,
            remainingAmountEGP: Math.max(0, pkgTotalEGP - pkgDepositEGP),
            remainingAmountEUR: Math.max(0, Number((pkgTotalEUR - pkgDepositEUR).toFixed(2))),
            cardLast4,
            transportInfo:
              typeof body.pickupLocation === 'string' && body.pickupLocation.trim()
                ? body.pickupLocation.trim()
                : pkg?.sharedTransportVehicle || 'نقل سياحي ضمن الباقة',
            ...(typeof body.delegateUserId === 'string' && body.delegateUserId.trim()
              ? { delegateUserId: body.delegateUserId.trim().slice(0, 80) }
              : {}),
            ...(typeof body.delegateName === 'string' && body.delegateName.trim()
              ? { delegateName: body.delegateName.trim().slice(0, 120) }
              : {}),
            status: 'pending_approval',
            notes: typeof body.notes === 'string' ? body.notes.trim() : undefined,
            createdAt: 'الآن (حجز باقة مباشرة من المتجر)'
          };
          await writeDomainStore('bookings_trips', [newPackageBooking, ...safeTripList]);
          return {
            status: 201 as const,
            entityKind: 'trip' as const,
            tripBooking: newPackageBooking
          };
        }

        if (requestedEntityKind === 'trip') {
          const tripBookingCode = `TR-${Math.floor(1000 + Math.random() * 8999)}`;
          const newTripBooking = {
            id: `pub-trp-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
            bookingCode: tripBookingCode,
            activityId: savedActivityId,
            ...(resaleSubId ? { resaleSubscriberId: resaleSubId } : {}),
            tripTitle: savedBookingTitle,
            tripType:
              authoritativeBreakdown?.bookingMode === 'private_group'
                ? 'private_charter'
                : 'group_trip',
            linkedActivities: [savedBookingTitle],
            departureDate: tripDate,
            departureTime: slotLabel,
            customerName,
            customerPhone,
            customerType: resolvedCustomerType,
            adultsCount,
            childrenCount,
            infantsCount,
            totalPriceEGP: finalTotalEGP,
            totalPriceEUR: finalTotalEUR,
            selectedPaidAddons: incomingAddons.length > 0 ? incomingAddons : undefined,
            paymentMethod,
            paymentStatus,
            bookingMode: authoritativeBreakdown?.bookingMode || bookingMode,
            promoCode: authoritativeBreakdown?.appliedPromo?.code,
            promoDiscountEGP,
            promoDiscountEUR,
            depositAmountEGP: depositEGP,
            depositAmountEUR: depositEUR,
            remainingAmountEGP: remainingEGP,
            remainingAmountEUR: remainingEUR,
            cardLast4,
            transportInfo:
              typeof body.pickupLocation === 'string' && body.pickupLocation.trim()
                ? body.pickupLocation.trim()
                : 'حضور ذاتي لموقع التجمع',
            ...(typeof body.delegateUserId === 'string' && body.delegateUserId.trim()
              ? { delegateUserId: body.delegateUserId.trim().slice(0, 80) }
              : {}),
            ...(typeof body.delegateName === 'string' && body.delegateName.trim()
              ? { delegateName: body.delegateName.trim().slice(0, 120) }
              : {}),
            status: 'pending_approval',
            notes: typeof body.notes === 'string' ? body.notes.trim() : undefined,
            createdAt: 'الآن (حجز مباشر من المتجر)'
          };
          await writeDomainStore('bookings_trips', [newTripBooking, ...safeTripList]);
          return {
            status: 201 as const,
            entityKind: 'trip' as const,
            tripBooking: newTripBooking
          };
        }

        const newBooking = {
          id: `pub-req-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
          bookingCode: `ZN-${Math.floor(10000 + Math.random() * 89999)}`,
          activityId: savedActivityId,
          ...(resaleSubId ? { resaleSubscriberId: resaleSubId } : {}),
          activityName: savedBookingTitle,
          slotLabel,
          tripDate,
          customerName,
          customerPhone,
          customerType: resolvedCustomerType,
          ...(customerNationality ? { customerNationality } : {}),
          customerScope: body.customerScope === 'company' ? 'company' : 'platform',
          registeredCompanyId:
            typeof body.registeredCompanyId === 'string' ? body.registeredCompanyId : undefined,
          registeredCompanyName:
            typeof body.registeredCompanyName === 'string' ? body.registeredCompanyName : undefined,
          adultsCount,
          childrenCount,
          infantsCount,
          totalPriceEGP: finalTotalEGP,
          totalPriceEUR: finalTotalEUR,
          selectedPaidAddons: incomingAddons.length > 0 ? incomingAddons : undefined,
          requiresPickup: Boolean(body.requiresPickup),
          pickupLocation:
            typeof body.pickupLocation === 'string' && body.pickupLocation.trim()
              ? body.pickupLocation.trim()
              : 'حضور ذاتي لموقع النشاط',
          deadlineMinutesRemaining: ((catalogItem?.approvalDeadlineHours || 4) * 60),
          status: 'pending_approval',
          paymentMethod,
          paymentStatus,
          bookingMode: authoritativeBreakdown?.bookingMode || bookingMode,
          promoCode: authoritativeBreakdown?.appliedPromo?.code,
          promoDiscountEGP,
          promoDiscountEUR,
          depositAmountEGP: depositEGP,
          depositAmountEUR: depositEUR,
          remainingAmountEGP: remainingEGP,
          remainingAmountEUR: remainingEUR,
          cardLast4,
          ...(typeof body.delegateUserId === 'string' && body.delegateUserId.trim()
            ? { delegateUserId: body.delegateUserId.trim().slice(0, 80) }
            : {}),
          ...(typeof body.delegateName === 'string' && body.delegateName.trim()
            ? { delegateName: body.delegateName.trim().slice(0, 120) }
            : {}),
          entityKind: 'activity',
          createdAt: 'الآن (حجز مباشر من المتجر)'
        };
        await writeDomainStore('bookings_activities', [newBooking, ...safeActList]);
        return {
          status: 201 as const,
          entityKind: 'activity' as const,
          booking: newBooking
        };
      });

      if ('error' in result) {
        res.status(result.status).json({ error: result.error });
        return;
      }

      if (result.entityKind === 'trip') {
        res.status(201).json({
          entityKind: 'trip',
          tripBooking: result.tripBooking,
          booking: result.tripBooking
        });
        return;
      }

      res.status(201).json({ entityKind: 'activity', booking: result.booking });
    } catch (err) {
      console.error('POST /api/public/bookings failed:', err);
      res.status(500).json({ error: 'تعذر تسجيل الحجز' });
    }
  });

  app.get('/api/public/my-bookings', async (req, res) => {
    try {
      const phone = typeof req.query.phone === 'string' ? normalizePhoneServer(req.query.phone) : '';
      const code = typeof req.query.code === 'string' ? req.query.code.trim().toLowerCase() : '';
      if (!phone || !code || phone.length < 7) {
        res.status(400).json({ error: 'لحماية الخصوصية، يرجى إدخال رقم الهاتف وكود الحجز معاً' });
        return;
      }

      const [actBookings, tripBookings, inTripReqs] = await Promise.all([
        readDomainStore<Array<Record<string, unknown>>>('bookings_activities', []),
        readDomainStore<Array<Record<string, unknown>>>('bookings_trips', []),
        readDomainStore<Array<Record<string, unknown>>>('in_trip_requests', [])
      ]);

      const matchesRecord = (r: Record<string, unknown>) => {
        const rPhone = normalizePhoneServer(String(r.customerPhone || ''));
        const rCode = String(r.bookingCode || '').trim().toLowerCase();
        const phoneMatch = Boolean(rPhone && rPhone === phone);
        const codeMatch = Boolean(rCode && rCode === code);
        return phoneMatch && codeMatch;
      };

      res.json({
        activityBookings: (Array.isArray(actBookings) ? actBookings : []).filter(matchesRecord),
        tripBookings: (Array.isArray(tripBookings) ? tripBookings : []).filter(matchesRecord),
        inTripRequests: (Array.isArray(inTripReqs) ? inTripReqs : []).filter((r) => {
          const rPhone = normalizePhoneServer(String(r.customerPhone || ''));
          const rCode = String(r.linkedBookingCode || '').trim().toLowerCase();
          return rPhone === phone && rCode === code;
        })
      });
    } catch (err) {
      console.error('GET /api/public/my-bookings failed:', err);
      res.status(500).json({ error: 'تعذر البحث عن الحجوزات' });
    }
  });

  function restoreExperienceSlotsAndStatsServer(
    items: StoredActivityRecord[],
    targetMatch: { id?: string; name?: string },
    slotLabel: string,
    totalPax: number,
    totalPriceEGP: number,
    totalPriceEUR: number
  ): { nextItems: StoredActivityRecord[]; changed: boolean } {
    let changed = false;
    const nextItems = items.map((item) => {
      const matches =
        (targetMatch.id && item.id === targetMatch.id) ||
        (targetMatch.name && item.name === targetMatch.name);
      if (!matches) return item;
      changed = true;
      const rawSlots = Array.isArray(item.slots) ? (item.slots as Array<Record<string, unknown>>) : [];
      const nextSlots = rawSlots.map((slot) => {
        if (String(slot.timeLabel || '') !== slotLabel) return slot;
        const maxCap = Number(slot.maxCapacity || 0);
        const oldBooked = Number(slot.bookedCount || 0);
        const newBooked = Math.max(0, oldBooked - Math.max(0, totalPax));
        return {
          ...slot,
          bookedCount: newBooked,
          availableCount: Math.min(maxCap, Math.max(0, maxCap - newBooked))
        };
      });
      const oldStats =
        item.stats && typeof item.stats === 'object'
          ? (item.stats as Record<string, unknown>)
          : {};
      const nextStats = {
        ...oldStats,
        bookingsCount: Math.max(0, Number(oldStats.bookingsCount || 0) - 1),
        revenueEGP: Math.max(0, Number(oldStats.revenueEGP || 0) - Math.max(0, totalPriceEGP)),
        revenueEUR: Math.max(
          0,
          Number((Number(oldStats.revenueEUR || 0) - Math.max(0, totalPriceEUR)).toFixed(2))
        )
      };
      return {
        ...item,
        slots: nextSlots,
        stats: nextStats
      };
    });
    return { nextItems, changed };
  }

  app.post('/api/public/bookings/:id/cancel', async (req, res) => {
    try {
      const targetId = req.params.id;
      const body = (req.body ?? {}) as { customerPhone?: string; bookingCode?: string; reason?: string };
      const phone = normalizePhoneServer(String(body.customerPhone || ''));
      const code = String(body.bookingCode || '').trim().toLowerCase();

      type CancelActResult =
        | { kind: 'error'; status: 400; error: string }
        | { kind: 'ok'; booking: Record<string, unknown> | null };

      const result: CancelActResult = await enqueueActivitiesDbMutation(async () => {
        const [list, allActs] = await Promise.all([
          readDomainStore<Array<Record<string, unknown>>>('bookings_activities', []),
          readActivitiesDb()
        ]);
        const safeList = Array.isArray(list) ? list : [];
        let found: Record<string, unknown> | null = null;
        let blockedError: string | null = null;
        let shouldRestoreSlot = false;
        let restoreActivityId = '';
        let restoreActivityName = '';
        let restoreSlotLabel = '';
        let restorePax = 0;
        let restoreEgp = 0;
        let restoreEur = 0;

        const next = safeList.slice();
        for (let i = 0; i < next.length; i++) {
          const r = next[i];
          if (String(r.id) !== targetId) continue;
          const rPhone = normalizePhoneServer(String(r.customerPhone || ''));
          const rCode = String(r.bookingCode || '').trim().toLowerCase();
          const authorized =
            phone && code ? rPhone === phone && rCode === code : (phone && rPhone === phone) || (code && rCode === code);
          if (!authorized) continue;

          const prevStatus = String(r.status || '');
          if (prevStatus === 'completed') {
            blockedError = 'لا يمكن إلغاء حجز مكتمل وتم تنفيذه بالفعل';
            break;
          }
          if (prevStatus === 'auto_cancelled' || prevStatus === 'rejected') {
            found = r;
            break;
          }

          if (prevStatus === 'approved') {
            shouldRestoreSlot = true;
            restoreActivityId = String(r.activityId || '');
            restoreActivityName = String(r.activityName || '');
            restoreSlotLabel = String(r.slotLabel || '');
            restorePax =
              Number(r.adultsCount || 0) +
              Number(r.childrenCount || 0) +
              Number(r.infantsCount || 0);
            restoreEgp = Number(r.totalPriceEGP || 0);
            restoreEur = Number(r.totalPriceEUR || 0);
          }

          const act = allActs.find((a) => a.id === String(r.activityId || '')) as unknown as
            | Activity
            | undefined;
          const paidEGP =
            r.paymentStatus === 'paid'
              ? Number(r.totalPriceEGP || 0)
              : r.paymentStatus === 'deposit'
                ? Number(r.depositAmountEGP || Math.round(Number(r.totalPriceEGP || 0) * 0.3))
                : 0;
          const paidEUR =
            r.paymentStatus === 'paid'
              ? Number(r.totalPriceEUR || 0)
              : r.paymentStatus === 'deposit'
                ? Number(r.depositAmountEUR || Number((Number(r.totalPriceEUR || 0) * 0.3).toFixed(2)))
                : 0;

          const refundEval = evaluateCancellationRefund({
            policy: act?.cancellationPolicy,
            tripDate: String(r.tripDate || ''),
            slotLabel: String(r.slotLabel || ''),
            paidAmountEGP: paidEGP,
            paidAmountEUR: paidEUR
          });

          const hasPaid = paidEGP > 0 || paidEUR > 0;
          found = {
            ...r,
            status: 'auto_cancelled',
            rejectionReason: body.reason?.trim() || 'تم الإلغاء بناءً على طلب العميل',
            refundStatus: !hasPaid
              ? 'none'
              : refundEval.tier === 'full'
                ? 'full_refund_pending'
                : refundEval.tier === 'partial'
                  ? 'partial_refund_pending'
                  : 'none',
            refundAmountEGP: refundEval.refundAmountEGP,
            refundAmountEUR: refundEval.refundAmountEUR,
            cancellationPolicySummary: refundEval.summaryAr
          };
          next[i] = found;
          break;
        }

        if (blockedError) {
          return { kind: 'error', status: 400, error: blockedError };
        }
        if (found) {
          await writeDomainStore('bookings_activities', next);
          if (shouldRestoreSlot) {
            const restored = restoreExperienceSlotsAndStatsServer(
              allActs,
              { id: restoreActivityId, name: restoreActivityName },
              restoreSlotLabel,
              restorePax,
              restoreEgp,
              restoreEur
            );
            if (restored.changed) {
              await writeActivitiesDb(restored.nextItems);
            }
          }
        }
        return { kind: 'ok', booking: found };
      });

      if (result.kind === 'error') {
        res.status(result.status).json({ error: result.error });
        return;
      }
      if (!result.booking) {
        res.status(404).json({ error: 'تعذر التحقق من ملكية الحجز أو العثور عليه' });
        return;
      }
      res.json({ booking: result.booking });
    } catch (err) {
      console.error('POST /api/public/bookings/:id/cancel failed:', err);
      res.status(500).json({ error: 'تعذر إلغاء الحجز' });
    }
  });

  app.post('/api/public/trip-bookings/:id/cancel', async (req, res) => {
    try {
      const targetId = req.params.id;
      const body = (req.body ?? {}) as { customerPhone?: string; bookingCode?: string; reason?: string };
      const phone = normalizePhoneServer(String(body.customerPhone || ''));
      const code = String(body.bookingCode || '').trim().toLowerCase();

      type CancelTripResult =
        | { kind: 'error'; status: 400; error: string }
        | { kind: 'ok'; tripBooking: Record<string, unknown> | null };

      const result: CancelTripResult = await enqueueActivitiesDbMutation(async () => {
        const [list, allTrips] = await Promise.all([
          readDomainStore<Array<Record<string, unknown>>>('bookings_trips', []),
          readTripsDb()
        ]);
        const safeList = Array.isArray(list) ? list : [];
        let found: Record<string, unknown> | null = null;
        let blockedError: string | null = null;
        let shouldRestoreSlot = false;
        let restoreActivityId = '';
        let restoreTripTitle = '';
        let restoreSlotLabel = '';
        let restorePax = 0;
        let restoreEgp = 0;
        let restoreEur = 0;

        const next = safeList.slice();
        for (let i = 0; i < next.length; i++) {
          const r = next[i];
          if (String(r.id) !== targetId) continue;
          const rPhone = normalizePhoneServer(String(r.customerPhone || ''));
          const rCode = String(r.bookingCode || '').trim().toLowerCase();
          const authorized =
            phone && code ? rPhone === phone && rCode === code : (phone && rPhone === phone) || (code && rCode === code);
          if (!authorized) continue;

          const prevStatus = String(r.status || '');
          if (prevStatus === 'completed') {
            blockedError = 'لا يمكن إلغاء حجز رحلة مكتمل وتم تنفيذه بالفعل';
            break;
          }
          if (prevStatus === 'cancelled') {
            found = r;
            break;
          }

          if (prevStatus === 'confirmed') {
            shouldRestoreSlot = true;
            restoreActivityId = String(r.activityId || '');
            restoreTripTitle = String(r.tripTitle || '');
            restoreSlotLabel = String(r.departureTime || '');
            restorePax =
              Number(r.adultsCount || 0) +
              Number(r.childrenCount || 0) +
              Number(r.infantsCount || 0);
            restoreEgp = Number(r.totalPriceEGP || 0);
            restoreEur = Number(r.totalPriceEUR || 0);
          }

          const trp = allTrips.find(
            (t) => t.id === String(r.activityId || '') || t.name === String(r.tripTitle || '')
          ) as unknown as Activity | undefined;
          const paidEGP =
            r.paymentStatus === 'paid'
              ? Number(r.totalPriceEGP || 0)
              : r.paymentStatus === 'deposit'
                ? Number(r.depositAmountEGP || Math.round(Number(r.totalPriceEGP || 0) * 0.3))
                : 0;
          const paidEUR =
            r.paymentStatus === 'paid'
              ? Number(r.totalPriceEUR || 0)
              : r.paymentStatus === 'deposit'
                ? Number(r.depositAmountEUR || Number((Number(r.totalPriceEUR || 0) * 0.3).toFixed(2)))
                : 0;

          const refundEval = evaluateCancellationRefund({
            policy: trp?.cancellationPolicy,
            tripDate: String(r.departureDate || ''),
            slotLabel: String(r.departureTime || ''),
            paidAmountEGP: paidEGP,
            paidAmountEUR: paidEUR
          });

          const hasPaid = paidEGP > 0 || paidEUR > 0;
          found = {
            ...r,
            status: 'cancelled',
            rejectionReason: body.reason?.trim() || 'تم الإلغاء بناءً على طلب العميل',
            refundStatus: !hasPaid
              ? 'none'
              : refundEval.tier === 'full'
                ? 'full_refund_pending'
                : refundEval.tier === 'partial'
                  ? 'partial_refund_pending'
                  : 'none',
            refundAmountEGP: refundEval.refundAmountEGP,
            refundAmountEUR: refundEval.refundAmountEUR,
            cancellationPolicySummary: refundEval.summaryAr
          };
          next[i] = found;
          break;
        }

        if (blockedError) {
          return { kind: 'error', status: 400, error: blockedError };
        }
        if (found) {
          await writeDomainStore('bookings_trips', next);
          if (shouldRestoreSlot) {
            const restored = restoreExperienceSlotsAndStatsServer(
              allTrips,
              { id: restoreActivityId, name: restoreTripTitle },
              restoreSlotLabel,
              restorePax,
              restoreEgp,
              restoreEur
            );
            if (restored.changed) {
              await writeTripsDb(restored.nextItems);
            }
          }
        }
        return { kind: 'ok', tripBooking: found };
      });

      if (result.kind === 'error') {
        res.status(result.status).json({ error: result.error });
        return;
      }
      if (!result.tripBooking) {
        res.status(404).json({ error: 'تعذر التحقق من ملكية حجز الرحلة أو العثور عليه' });
        return;
      }
      res.json({ tripBooking: result.tripBooking });
    } catch (err) {
      console.error('POST /api/public/trip-bookings/:id/cancel failed:', err);
      res.status(500).json({ error: 'تعذر إلغاء حجز الرحلة' });
    }
  });

  app.patch('/api/public/bookings/:id/reschedule', async (req, res) => {
    try {
      const targetId = req.params.id;
      const body = (req.body ?? {}) as {
        customerPhone?: string;
        bookingCode?: string;
        tripDate?: string;
        slotLabel?: string;
      };
      const phone = normalizePhoneServer(String(body.customerPhone || ''));
      const code = String(body.bookingCode || '').trim().toLowerCase();
      const nextDate = String(body.tripDate || '').trim();
      const nextSlot = String(body.slotLabel || '').trim();
      const todayIso = new Date().toISOString().split('T')[0];

      if (!nextDate || nextDate < todayIso) {
        res.status(400).json({ error: 'يرجى اختيار تاريخ سارٍ لتعديل الموعد' });
        return;
      }

      const result = await enqueueActivitiesDbMutation(async () => {
        const [list, allActs, maintBlocks] = await Promise.all([
          readDomainStore<Array<Record<string, unknown>>>('bookings_activities', []),
          readActivitiesDb(),
          readDomainStore<ResourceMaintenanceBlock[]>('maintenance_blocks', [])
        ]);
        const safeList = Array.isArray(list) ? list : [];
        const safeBlocks = Array.isArray(maintBlocks) ? maintBlocks : [];
        const existing = safeList.find((r) => String(r.id) === targetId);
        if (!existing) return { status: 404 as const, error: 'تعذر العثور على الحجز' };

        const rPhone = normalizePhoneServer(String(existing.customerPhone || ''));
        const rCode = String(existing.bookingCode || '').trim().toLowerCase();
        const authorized =
          phone && code ? rPhone === phone && rCode === code : (phone && rPhone === phone) || (code && rCode === code);
        if (!authorized) {
          return { status: 403 as const, error: 'تعذر التحقق من ملكية الحجز' };
        }

        const chosenSlotLabel = nextSlot || String(existing.slotLabel || '09:00 ص');
        const act = allActs.find((a) => a.id === String(existing.activityId || '')) as unknown as
          | Activity
          | undefined;
        if (act) {
          const slotObj = act.slots?.find((s) => s.timeLabel === chosenSlotLabel) || act.slots?.[0];
          if (slotObj && !isSlotOperatingOnDate(slotObj, nextDate)) {
            return {
              status: 400 as const,
              error: `النشاط غير متاح في يوم ${nextDate}. يرجى اختيار يوم تشغيل متاح.`
            };
          }
          const eqSet = new Set(act.equipmentIds || []);
          const blocked = safeBlocks.find(
            (blk) => eqSet.has(blk.resourceId) && nextDate >= blk.startDate && nextDate <= blk.endDate
          );
          if (blocked) {
            return {
              status: 400 as const,
              error: `المعدة «${blocked.resourceName}» في صيانة بتاريخ ${nextDate}. يرجى اختيار تاريخ آخر.`
            };
          }
          const maxCap = Math.max(1, slotObj?.maxCapacity || slotObj?.availableCount || 14);
          const otherSeats = safeList
            .filter(
              (b) =>
                String(b.id) !== targetId &&
                String(b.activityId || '') === act.id &&
                String(b.tripDate || '') === nextDate &&
                String(b.slotLabel || '') === (slotObj?.timeLabel || chosenSlotLabel) &&
                b.status !== 'rejected' &&
                b.status !== 'auto_cancelled'
            )
            .reduce((s, b) => s + Number(b.adultsCount || 0) + Number(b.childrenCount || 0), 0);
          const reqSeats = Number(existing.adultsCount || 0) + Number(existing.childrenCount || 0);
          if (otherSeats + reqSeats > maxCap) {
            return {
              status: 400 as const,
              error: `لا توجد مقاعد كافية في الموعد الجديد (${nextDate} · ${chosenSlotLabel}).`
            };
          }
        }

        const updatedRecord = {
          ...existing,
          tripDate: nextDate,
          slotLabel: chosenSlotLabel,
          status: 'pending_approval'
        };
        const nextList = safeList.map((r) => (String(r.id) === targetId ? updatedRecord : r));
        await writeDomainStore('bookings_activities', nextList);
        return { status: 200 as const, booking: updatedRecord };
      });

      if ('error' in result) {
        res.status(result.status).json({ error: result.error });
        return;
      }
      res.json({ booking: result.booking });
    } catch (err) {
      console.error('PATCH /api/public/bookings/:id/reschedule failed:', err);
      res.status(500).json({ error: 'تعذر تعديل موعد الحجز' });
    }
  });

  app.patch('/api/public/trip-bookings/:id/reschedule', async (req, res) => {
    try {
      const targetId = req.params.id;
      const body = (req.body ?? {}) as {
        customerPhone?: string;
        bookingCode?: string;
        departureDate?: string;
        departureTime?: string;
      };
      const phone = normalizePhoneServer(String(body.customerPhone || ''));
      const code = String(body.bookingCode || '').trim().toLowerCase();
      const nextDate = String(body.departureDate || '').trim();
      const nextTime = String(body.departureTime || '').trim();
      const todayIso = new Date().toISOString().split('T')[0];

      if (!nextDate || nextDate < todayIso) {
        res.status(400).json({ error: 'يرجى اختيار تاريخ سارٍ لتعديل موعد الرحلة' });
        return;
      }

      const result = await enqueueActivitiesDbMutation(async () => {
        const [list, allTrips, maintBlocks] = await Promise.all([
          readDomainStore<Array<Record<string, unknown>>>('bookings_trips', []),
          readTripsDb(),
          readDomainStore<ResourceMaintenanceBlock[]>('maintenance_blocks', [])
        ]);
        const safeList = Array.isArray(list) ? list : [];
        const safeBlocks = Array.isArray(maintBlocks) ? maintBlocks : [];
        const existing = safeList.find((r) => String(r.id) === targetId);
        if (!existing) return { status: 404 as const, error: 'تعذر العثور على حجز الرحلة' };

        const rPhone = normalizePhoneServer(String(existing.customerPhone || ''));
        const rCode = String(existing.bookingCode || '').trim().toLowerCase();
        const authorized =
          phone && code ? rPhone === phone && rCode === code : (phone && rPhone === phone) || (code && rCode === code);
        if (!authorized) {
          return { status: 403 as const, error: 'تعذر التحقق من ملكية حجز الرحلة' };
        }

        const chosenTime = nextTime || String(existing.departureTime || '09:00 ص');
        const trp = allTrips.find(
          (t) => t.id === String(existing.activityId || '') || t.name === String(existing.tripTitle || '')
        ) as unknown as Activity | undefined;
        if (trp) {
          const slotObj = trp.slots?.find((s) => s.timeLabel === chosenTime) || trp.slots?.[0];
          if (slotObj && !isSlotOperatingOnDate(slotObj, nextDate)) {
            return {
              status: 400 as const,
              error: `الرحلة غير متاحة يوم ${nextDate}. يرجى اختيار يوم تشغيل متاح.`
            };
          }
          const eqSet = new Set(trp.equipmentIds || []);
          const blocked = safeBlocks.find(
            (blk) => eqSet.has(blk.resourceId) && nextDate >= blk.startDate && nextDate <= blk.endDate
          );
          if (blocked) {
            return {
              status: 400 as const,
              error: `المعدة «${blocked.resourceName}» في صيانة بتاريخ ${nextDate}.`
            };
          }
        }

        const updatedRecord = {
          ...existing,
          departureDate: nextDate,
          departureTime: chosenTime,
          status: 'pending_approval'
        };
        const nextList = safeList.map((r) => (String(r.id) === targetId ? updatedRecord : r));
        await writeDomainStore('bookings_trips', nextList);
        return { status: 200 as const, tripBooking: updatedRecord };
      });

      if ('error' in result) {
        res.status(result.status).json({ error: result.error });
        return;
      }
      res.json({ tripBooking: result.tripBooking });
    } catch (err) {
      console.error('PATCH /api/public/trip-bookings/:id/reschedule failed:', err);
      res.status(500).json({ error: 'تعذر تعديل موعد حجز الرحلة' });
    }
  });

  app.post('/api/public/reviews', async (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const targetKind = body.targetKind === 'trip' ? 'trip' : 'activity';
      const targetId = typeof body.targetId === 'string' ? body.targetId.trim() : '';
      const targetTitle = typeof body.targetTitle === 'string' ? body.targetTitle.trim() : '';
      const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
      const customerPhone = typeof body.customerPhone === 'string' ? body.customerPhone.trim() : '';
      const verifiedBookingCode =
        typeof body.verifiedBookingCode === 'string' ? body.verifiedBookingCode.trim() : '';
      const comment = typeof body.comment === 'string' ? body.comment.trim() : '';
      const rating = Math.min(5, Math.max(1, Math.round(Number(body.rating) || 5)));

      if (!targetId || !customerName || !comment || !verifiedBookingCode) {
        res.status(400).json({
          error: 'يرجى اختيار حجز مكتمل وإدخال الاسم والتقييم والتعليق'
        });
        return;
      }

      const normPhone = (val?: unknown) =>
        typeof val === 'string' ? val.replace(/[^\d]/g, '').trim() : '';
      const reqPhoneNorm = normPhone(customerPhone);
      const reqCodeNorm = verifiedBookingCode.toLowerCase();

      const result = await enqueueActivitiesDbMutation(async () => {
        const [actBookings, trpBookings, missions, list] = await Promise.all([
          readDomainStore<Array<Record<string, unknown>>>('bookings_activities', []),
          readDomainStore<Array<Record<string, unknown>>>('bookings_trips', []),
          readDomainStore<Array<Record<string, unknown>>>('driver_missions', []),
          readDomainStore<Array<Record<string, unknown>>>('reviews', [])
        ]);

        const safeList = Array.isArray(list) ? list : [];
        const duplicate = safeList.some(
          (r) =>
            typeof r.verifiedBookingCode === 'string' &&
            r.verifiedBookingCode.trim().toLowerCase() === reqCodeNorm
        );
        if (duplicate) {
          return { status: 409 as const, error: 'تم إرسال تقييم موثق لهذا الحجز مسبقاً' };
        }

        const completedMissionIds = new Set(
          (Array.isArray(missions) ? missions : [])
            .filter((m) => m.status === 'completed' && typeof m.bookingId === 'string')
            .map((m) => String(m.bookingId))
        );

        const seedCompletedFallback: Array<Record<string, unknown>> = [
          {
            id: 'req-104',
            bookingCode: 'ZN-84815',
            activityId: 'act-safari-02',
            customerPhone: '+201277889900',
            status: 'completed'
          },
          {
            id: 'trp-bk-204',
            bookingCode: 'TR-5107',
            tripTitle: 'رحلة جماعية منظمة - سنوركلينج شعاب الفانوس والدلافين',
            customerPhone: '+20 111 320 4490',
            status: 'completed'
          }
        ];

        const allAct = [...(Array.isArray(actBookings) ? actBookings : []), seedCompletedFallback[0]];
        const allTrip = [...(Array.isArray(trpBookings) ? trpBookings : []), seedCompletedFallback[1]];

        const matchedAct = allAct.find(
          (b) =>
            typeof b.bookingCode === 'string' &&
            b.bookingCode.trim().toLowerCase() === reqCodeNorm
        );
        const matchedTrip = allTrip.find(
          (tb) =>
            typeof tb.bookingCode === 'string' &&
            tb.bookingCode.trim().toLowerCase() === reqCodeNorm
        );

        const matched = matchedAct || matchedTrip;
        if (!matched) {
          return {
            status: 403 as const,
            error: 'لا يمكن إرسال التقييم قبل استكمال النشاط أو الرحلة وتأكيد تأديتها.'
          };
        }

        const matchedPhoneNorm = normPhone(matched.customerPhone);
        if (reqPhoneNorm && matchedPhoneNorm && reqPhoneNorm !== matchedPhoneNorm) {
          return {
            status: 403 as const,
            error: 'رقم الهاتف لا يطابق الحجز المسجّل.'
          };
        }

        const isCompleted =
          matched.status === 'completed' ||
          (typeof matched.id === 'string' && completedMissionIds.has(matched.id));

        if (!isCompleted) {
          return {
            status: 403 as const,
            error: 'لا يمكن تقييم النشاط أو الرحلة قبل استكمالها وتأكيد تأديتها.'
          };
        }

        const newReview = {
          id: `rev-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
          targetKind,
          targetId,
          targetTitle,
          customerName,
          customerPhone: customerPhone || undefined,
          rating,
          comment,
          verifiedBookingCode,
          createdAt: new Date().toISOString().split('T')[0]
        };
        await writeDomainStore('reviews', [newReview, ...safeList]);
        return { status: 201 as const, review: newReview };
      });

      if ('error' in result) {
        res.status(result.status).json({ error: result.error });
        return;
      }

      res.status(201).json({ review: result.review });
    } catch (err) {
      console.error('POST /api/public/reviews failed:', err);
      res.status(500).json({ error: 'تعذر حفظ التقييم' });
    }
  });

  app.get('/api/public/support-inquiries', async (req, res) => {
    try {
      const list = await readDomainStore<Array<Record<string, unknown>>>('support_inquiries', []);
      const safeList = Array.isArray(list) ? list : [];
      const customerId =
        typeof req.query.customerId === 'string' ? req.query.customerId.trim() : '';
      const rawPhone = typeof req.query.phone === 'string' ? req.query.phone.trim() : '';
      const normPhone = rawPhone.replace(/[^\d]/g, '');

      const filtered =
        customerId || normPhone
          ? safeList.filter((item) => {
              if (customerId && String(item.customerId || '') === customerId) return true;
              if (normPhone) {
                const itemPhoneNorm = String(item.customerPhone || '').replace(/[^\d]/g, '');
                if (itemPhoneNorm && itemPhoneNorm === normPhone) return true;
              }
              return false;
            })
          : safeList;

      res.json({ inquiries: filtered });
    } catch (err) {
      console.error('GET /api/public/support-inquiries failed:', err);
      res.status(500).json({ error: 'تعذر قراءة طلبات الدعم' });
    }
  });

  app.post('/api/public/support-inquiries', async (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
      const message = typeof body.message === 'string' ? body.message.trim() : '';
      if (!subject || !message) {
        res.status(400).json({ error: 'يرجى إدخال موضوع الرسالة وتفاصيل الطلب' });
        return;
      }

      const inquiry = {
        id:
          typeof body.id === 'string' && body.id.trim()
            ? body.id.trim()
            : `SUP-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
        customerId: typeof body.customerId === 'string' ? body.customerId.trim() : '',
        customerName:
          typeof body.customerName === 'string' ? body.customerName.trim() : '',
        customerPhone:
          typeof body.customerPhone === 'string' ? body.customerPhone.trim() : '',
        subject: subject.slice(0, 200),
        message: message.slice(0, 2000),
        bookingCode:
          typeof body.bookingCode === 'string' ? body.bookingCode.trim() || undefined : undefined,
        status: 'open' as const,
        createdAt:
          typeof body.createdAt === 'string' && body.createdAt.trim()
            ? body.createdAt.trim()
            : new Date().toISOString()
      };

      await enqueueActivitiesDbMutation(async () => {
        const current = await readDomainStore<Array<Record<string, unknown>>>(
          'support_inquiries',
          []
        );
        const safeList = Array.isArray(current) ? current : [];
        const deduped = safeList.filter((item) => String(item.id || '') !== inquiry.id);
        await writeDomainStore('support_inquiries', [inquiry, ...deduped]);
      });

      res.status(201).json({ inquiry });
    } catch (err) {
      console.error('POST /api/public/support-inquiries failed:', err);
      res.status(500).json({ error: 'تعذر حفظ طلب الدعم الفني' });
    }
  });

  // --------------------------------------------------------------------------
  // AI Concierge & Automated Booking Assistant (/api/public/ai-concierge*)
  // --------------------------------------------------------------------------
  function containsSensitiveCardDataServer(text: string): boolean {
    if (!text) return false;
    const candidateMatches = text.match(/(?<!\+)(?:\d[ -]*?){13,19}/g) || [];
    for (const raw of candidateMatches) {
      const digits = raw.replace(/\D/g, '');
      if (digits.length >= 13 && digits.length <= 19) {
        // Basic Luhn check or explicit 16-digit card pattern
        let sum = 0;
        let dbl = false;
        for (let i = digits.length - 1; i >= 0; i--) {
          let d = Number(digits[i]);
          if (dbl) {
            d *= 2;
            if (d > 9) d -= 9;
          }
          sum += d;
          dbl = !dbl;
        }
        if (sum % 10 === 0 || digits.length === 16) return true;
      }
    }
    if (/(?:cvv|cvc)\s*[:=]?\s*\d{3,4}/i.test(text)) return true;
    return false;
  }

  interface ServerResaleMarkupEntry {
    id: string;
    subscriberId: string;
    subscriberName?: string;
    subscriberCompanyName?: string;
    activityId: string;
    activityKind?: 'activity' | 'trip';
    activityName?: string;
    enabled: boolean;
    profitType: 'fixed' | 'percentage';
    profitValueEGP: number;
    profitValueEUR: number;
    customOverrides?: {
      name?: string;
      summary?: string;
      description?: string;
      tripNature?: string;
      location?: { primarySite?: string; country?: string; city?: string };
      media?: Array<{ url?: string; thumbnailUrl?: string; type?: string }>;
      channels?: {
        ownerStorefront?: boolean;
        tourismMarketplace?: boolean;
        mobileApp?: boolean;
        b2bAgencies?: boolean;
        b2cCustomers?: boolean;
      };
    };
  }

  interface ScopedAiCatalogItem {
    catalogId: string;
    canonicalId: string;
    kind: 'activity' | 'trip';
    resaleSubscriberId?: string;
    isResellerItem: boolean;
    providerName: string;
    rawItem: Activity;
    title: string;
    description: string;
    city: string;
    category: string;
    durationLabel: string;
    imageUrl: string;
    currency: 'EGP' | 'EUR';
    rawUnitPrice: number;
    finalUnitPrice: number;
    discountPercentApprox: number;
    supportsPerPerson: boolean;
    supportsPrivateGroup: boolean;
    privateRawPrice: number;
    privateFinalPrice: number;
    privateMaxPax: number;
    nearestDate: string;
    remainingSeatsOnNearest: number;
    slots: string[];
    minPax: number;
    minAge: number;
    requiresTransfer: boolean;
    ratingAvg: number;
    ratingCount: number;
  }

  function applySubscriberResaleToCatalogServer(
    item: StoredActivityRecord,
    entry: ServerResaleMarkupEntry,
    overrideCatalogId?: string
  ): Activity {
    const raw = item as unknown as Activity;
    const egB2C = raw.pricing?.egyptianB2C;
    const egB2B = raw.pricing?.egyptianB2B;
    const frB2C = raw.pricing?.foreignerB2C;
    const frB2B = raw.pricing?.foreignerB2B;

    const profitType = entry.profitType === 'percentage' ? 'percentage' : 'fixed';
    const profitValEGP = Math.max(0, Number(entry.profitValueEGP) || 0);
    const profitValEUR = Math.max(0, Number(entry.profitValueEUR) || 0);
    const addMarkup = (base: number, val: number) =>
      base <= 0
        ? 0
        : profitType === 'percentage'
          ? Number((base * (1 + val / 100)).toFixed(2))
          : Number((base + val).toFixed(2));

    const baseAdultEGP =
      (egB2B?.adultEGP || 0) > 0 ? Number(egB2B!.adultEGP) : Number(egB2C?.adultEGP || 0);
    const baseChildEGP =
      (egB2B?.childEGP || 0) > 0 ? Number(egB2B!.childEGP) : Number(egB2C?.childEGP || 0);
    const baseInfantEGP =
      (egB2B?.infantEGP || 0) > 0 ? Number(egB2B!.infantEGP) : Number(egB2C?.infantEGP || 0);
    const basePrivEGP =
      (egB2B?.privateTotalEGP || 0) > 0
        ? Number(egB2B!.privateTotalEGP)
        : Number(egB2C?.privateTotalEGP || 0);

    const baseAdultEUR =
      (frB2B?.adultEUR || 0) > 0 ? Number(frB2B!.adultEUR) : Number(frB2C?.adultEUR || 0);
    const baseChildEUR =
      (frB2B?.childEUR || 0) > 0 ? Number(frB2B!.childEUR) : Number(frB2C?.childEUR || 0);
    const baseInfantEUR =
      (frB2B?.infantEUR || 0) > 0 ? Number(frB2B!.infantEUR) : Number(frB2C?.infantEUR || 0);
    const basePrivEUR =
      (frB2B?.privateTotalEUR || 0) > 0
        ? Number(frB2B!.privateTotalEUR)
        : Number(frB2C?.privateTotalEUR || 0);

    const ov = entry.customOverrides;
    return {
      ...raw,
      id: overrideCatalogId || raw.id,
      name: ov?.name?.trim() || raw.name,
      summary: ov?.summary !== undefined ? ov.summary : raw.summary,
      description: ov?.description?.trim() || raw.description,
      tripNature: ov?.tripNature !== undefined ? ov.tripNature : raw.tripNature,
      location: ov?.location
        ? {
            ...raw.location,
            primarySite: ov.location.primarySite ?? raw.location?.primarySite,
            country: ov.location.country ?? raw.location?.country,
            city: ov.location.city ?? raw.location?.city
          }
        : raw.location,
      media:
        ov?.media && ov.media.length > 0
          ? (ov.media as Activity['media'])
          : raw.media,
      owner: {
        ...raw.owner,
        id: entry.subscriberId,
        name: entry.subscriberName || raw.owner?.name || '',
        companyName: entry.subscriberCompanyName || entry.subscriberName || raw.owner?.companyName || ''
      },
      pricing: {
        ...raw.pricing,
        egyptianB2C: {
          ...egB2C,
          adultEGP: addMarkup(baseAdultEGP, profitValEGP),
          childEGP:
            baseChildEGP > 0
              ? addMarkup(
                  baseChildEGP,
                  profitType === 'percentage'
                    ? profitValEGP
                    : Number((profitValEGP * 0.6).toFixed(2))
                )
              : 0,
          infantEGP: baseInfantEGP,
          privateTotalEGP:
            basePrivEGP > 0 ? addMarkup(basePrivEGP, profitValEGP) : egB2C?.privateTotalEGP
        },
        foreignerB2C: {
          ...frB2C,
          adultEUR: addMarkup(baseAdultEUR, profitValEUR),
          childEUR:
            baseChildEUR > 0
              ? addMarkup(
                  baseChildEUR,
                  profitType === 'percentage'
                    ? profitValEUR
                    : Number((profitValEUR * 0.6).toFixed(2))
                )
              : 0,
          infantEUR: baseInfantEUR,
          privateTotalEUR:
            basePrivEUR > 0 ? addMarkup(basePrivEUR, profitValEUR) : frB2C?.privateTotalEUR
        }
      }
    };
  }

  function isResaleVisibleServer(
    entry: ServerResaleMarkupEntry | undefined,
    channel: 'company_storefront' | 'platform_storefront'
  ): boolean {
    if (!entry || !entry.enabled) return false;
    const ch = entry.customOverrides?.channels || {
      ownerStorefront: true,
      tourismMarketplace: false,
      mobileApp: false,
      b2bAgencies: false,
      b2cCustomers: false
    };
    if (channel === 'company_storefront') {
      return Boolean(ch.ownerStorefront || ch.b2cCustomers);
    }
    return Boolean(ch.tourismMarketplace || ch.b2cCustomers || ch.mobileApp);
  }

  function computeServerRemainingSeats(params: {
    canonicalId: string;
    itemName: string;
    item: Activity;
    tripDate: string;
    slotLabel: string;
    actBookings: Array<Record<string, unknown>>;
    tripBookings: Array<Record<string, unknown>>;
    maintBlocks: ResourceMaintenanceBlock[];
  }): { maxCap: number; remaining: number; opOk: boolean; blockedResource?: string } {
    const slotObj =
      params.item.slots?.find((s) => s.timeLabel === params.slotLabel) || params.item.slots?.[0];
    const effectiveLabel = slotObj?.timeLabel || params.slotLabel || '09:00 ص';
    const maxCap = Math.max(1, slotObj?.maxCapacity || slotObj?.availableCount || 12);

    const opOk = slotObj ? isSlotOperatingOnDate(slotObj, params.tripDate) : true;
    const eqIds = new Set(params.item.equipmentIds || []);
    const blocked = params.maintBlocks.find(
      (b) => eqIds.has(b.resourceId) && params.tripDate >= b.startDate && params.tripDate <= b.endDate
    );

    const bookedAct = params.actBookings
      .filter(
        (b) =>
          String(b.activityId || '') === params.canonicalId &&
          String(b.tripDate || '') === params.tripDate &&
          String(b.slotLabel || '') === effectiveLabel &&
          b.status !== 'rejected' &&
          b.status !== 'auto_cancelled'
      )
      .reduce((s, b) => s + Number(b.adultsCount || 0) + Number(b.childrenCount || 0), 0);

    const bookedTrp = params.tripBookings
      .filter(
        (tb) =>
          (String(tb.activityId || '') === params.canonicalId ||
            String(tb.tripTitle || '') === params.itemName) &&
          String(tb.departureDate || '') === params.tripDate &&
          String(tb.departureTime || '') === effectiveLabel &&
          tb.status !== 'cancelled'
      )
      .reduce((s, tb) => s + Number(tb.adultsCount || 0) + Number(tb.childrenCount || 0), 0);

    const bookedTotal = bookedAct + bookedTrp;
    const remaining =
      !opOk || blocked
        ? 0
        : slotObj && bookedTotal === 0
          ? Math.min(maxCap, slotObj.availableCount)
          : Math.max(0, maxCap - bookedTotal);

    return {
      maxCap,
      remaining,
      opOk,
      blockedResource: blocked?.resourceName
    };
  }

  async function loadScopedAiContextServer(params: {
    customerScope: 'platform' | 'company';
    companyId: string;
    companyName: string;
    registrationSource: 'platform_signup' | 'company_page' | 'booking_clerk';
    audience: 'egyptian' | 'foreigner';
  }) {
    const [
      allActs,
      allTrips,
      actBookings,
      trpBookings,
      maintBlocks,
      resaleMarkupsRaw,
      reviewsRaw,
      siteSettingsRaw,
      pricingRaw
    ] = await Promise.all([
      readActivitiesDb(),
      readTripsDb(),
      readDomainStore<Array<Record<string, unknown>>>('bookings_activities', []),
      readDomainStore<Array<Record<string, unknown>>>('bookings_trips', []),
      readDomainStore<ResourceMaintenanceBlock[]>('maintenance_blocks', []),
      readDomainStore<Record<string, ServerResaleMarkupEntry>>('subscriber_resale_markups', {}),
      readDomainStore<Array<Record<string, unknown>>>('reviews', []),
      readDomainStore<Record<string, Record<string, unknown>>>('owner_site_settings', {}),
      fs.readFile(PRICING_SETTINGS_DB_FILE, 'utf8').catch(() => 'null')
    ]);

    const safeActList = Array.isArray(actBookings) ? actBookings : [];
    const safeTripList = Array.isArray(trpBookings) ? trpBookings : [];
    const safeBlocks = Array.isArray(maintBlocks) ? maintBlocks : [];
    const safeReviews = Array.isArray(reviewsRaw) ? reviewsRaw : [];
    const pricingSettings = JSON.parse(pricingRaw) as PlatformFeeTaxConfig | null;
    const todayIso = new Date().toISOString().split('T')[0];

    const effectiveOwnerId =
      params.customerScope === 'company' && params.companyId ? params.companyId : 'user-ahmed';
    const ownerSiteCfg =
      siteSettingsRaw && typeof siteSettingsRaw === 'object'
        ? (siteSettingsRaw[effectiveOwnerId] as Record<string, unknown> | undefined)
        : undefined;
    const aiCfgRaw =
      ownerSiteCfg?.aiAssistant && typeof ownerSiteCfg.aiAssistant === 'object'
        ? (ownerSiteCfg.aiAssistant as Record<string, unknown>)
        : undefined;

    const rawMode = aiCfgRaw?.mode;
    const aiMode: 'off' | 'advisory_only' | 'advisory_and_booking' =
      rawMode === 'off' || rawMode === 'advisory_only' || rawMode === 'advisory_and_booking'
        ? rawMode
        : 'advisory_and_booking';

    const siteInfo = {
      ownerId: effectiveOwnerId,
      siteName:
        typeof ownerSiteCfg?.siteName === 'string' && ownerSiteCfg.siteName.trim()
          ? ownerSiteCfg.siteName.trim()
          : params.companyName || 'SanoSa للرحلات والأنشطة السياحية',
      sitePolicy: typeof ownerSiteCfg?.sitePolicy === 'string' ? ownerSiteCfg.sitePolicy.trim() : '',
      cancellationPolicySummary:
        typeof ownerSiteCfg?.cancellationPolicySummary === 'string'
          ? ownerSiteCfg.cancellationPolicySummary.trim()
          : '',
      contactPhone:
        typeof ownerSiteCfg?.contactPhone === 'string' ? ownerSiteCfg.contactPhone.trim() : '',
      aiMode,
      assistantName:
        typeof aiCfgRaw?.assistantName === 'string' && aiCfgRaw.assistantName.trim()
          ? aiCfgRaw.assistantName.trim()
          : 'مساعد الحجز الذكي',
      customInstructions:
        typeof aiCfgRaw?.customInstructions === 'string' ? aiCfgRaw.customInstructions.trim() : ''
    };

    const filterDirect = (item: StoredActivityRecord) => {
      if (!item || (item.status && item.status !== 'published')) return false;
      const ch = item.channels as
        | {
            ownerStorefront?: boolean;
            tourismMarketplace?: boolean;
            mobileApp?: boolean;
            b2cCustomers?: boolean;
          }
        | undefined;
      if (params.customerScope === 'company') {
        const matchesOwner =
          (params.companyId && item.owner?.id === params.companyId) ||
          (params.companyName && (item.owner?.companyName || '').trim() === params.companyName);
        if (!matchesOwner) return false;
        if (!ch) return true;
        if (params.registrationSource === 'booking_clerk') {
          return Boolean(ch.ownerStorefront || ch.b2cCustomers || ch.tourismMarketplace || ch.mobileApp);
        }
        return Boolean(ch.ownerStorefront || ch.b2cCustomers);
      }
      if (!ch) return true;
      return Boolean(ch.tourismMarketplace || ch.mobileApp || ch.b2cCustomers);
    };

    const rawEntries: Array<{
      catalogId: string;
      canonicalId: string;
      kind: 'activity' | 'trip';
      resaleSubscriberId?: string;
      isResellerItem: boolean;
      rawItem: Activity;
    }> = [];

    allActs.filter(filterDirect).forEach((a) => {
      rawEntries.push({
        catalogId: a.id,
        canonicalId: a.id,
        kind: 'activity',
        isResellerItem: false,
        rawItem: a as unknown as Activity
      });
    });
    allTrips.filter(filterDirect).forEach((t) => {
      rawEntries.push({
        catalogId: t.id,
        canonicalId: t.id,
        kind: 'trip',
        isResellerItem: false,
        rawItem: t as unknown as Activity
      });
    });

    const markupEntries = Object.values(
      resaleMarkupsRaw && typeof resaleMarkupsRaw === 'object' ? resaleMarkupsRaw : {}
    );
    if (params.customerScope === 'company' && params.companyId) {
      const existing = new Set(rawEntries.map((r) => r.catalogId));
      const companyMarkups = markupEntries.filter(
        (m) =>
          m &&
          m.subscriberId === params.companyId &&
          isResaleVisibleServer(m, 'company_storefront')
      );
      const actMap = new Map(allActs.map((a) => [a.id, a]));
      const tripMap = new Map(allTrips.map((t) => [t.id, t]));
      companyMarkups.forEach((m) => {
        if (existing.has(m.activityId)) return;
        const src =
          m.activityKind === 'trip'
            ? tripMap.get(m.activityId) || actMap.get(m.activityId)
            : actMap.get(m.activityId) || tripMap.get(m.activityId);
        if (!src || (src.status && src.status !== 'published')) return;
        existing.add(m.activityId);
        rawEntries.push({
          catalogId: m.activityId,
          canonicalId: src.id,
          kind: m.activityKind === 'trip' || tripMap.has(src.id) ? 'trip' : 'activity',
          resaleSubscriberId: m.subscriberId,
          isResellerItem: true,
          rawItem: applySubscriberResaleToCatalogServer(src, m)
        });
      });
    } else if (params.customerScope === 'platform') {
      const existing = new Set(rawEntries.map((r) => r.catalogId));
      const platformMarkups = markupEntries.filter((m) =>
        isResaleVisibleServer(m, 'platform_storefront')
      );
      const actMap = new Map(allActs.map((a) => [a.id, a]));
      const tripMap = new Map(allTrips.map((t) => [t.id, t]));
      platformMarkups.forEach((m) => {
        const src =
          m.activityKind === 'trip'
            ? tripMap.get(m.activityId) || actMap.get(m.activityId)
            : actMap.get(m.activityId) || tripMap.get(m.activityId);
        if (!src || (src.status && src.status !== 'published')) return;
        if (src.owner?.id === m.subscriberId) return;
        if (existing.has(m.id)) return;
        existing.add(m.id);
        rawEntries.push({
          catalogId: m.id,
          canonicalId: src.id,
          kind: m.activityKind === 'trip' || tripMap.has(src.id) ? 'trip' : 'activity',
          resaleSubscriberId: m.subscriberId,
          isResellerItem: true,
          rawItem: applySubscriberResaleToCatalogServer(src, m, m.id)
        });
      });
    }

    const reviewAgg = new Map<string, { sum: number; count: number }>();
    for (const rv of safeReviews) {
      const tid = String(rv.targetId || '');
      if (!tid) continue;
      const cur = reviewAgg.get(tid) || { sum: 0, count: 0 };
      cur.sum += Math.max(1, Math.min(5, Number(rv.rating) || 5));
      cur.count += 1;
      reviewAgg.set(tid, cur);
    }

    const currency: 'EGP' | 'EUR' = params.audience === 'egyptian' ? 'EGP' : 'EUR';

    const scopedCatalog: ScopedAiCatalogItem[] = rawEntries.map((entry) => {
      const it = entry.rawItem;
      const hasPerPerson = supportsPerPersonOption(it, params.audience);
      const hasPrivate = supportsPrivateGroupOption(it, params.audience);
      const defaultMode = resolveDefaultBookingMode(it, params.audience);

      const perPersonBrk = hasPerPerson
        ? computeAuthoritativeBookingBreakdown({
            item: it,
            audience: params.audience,
            tripDate: todayIso,
            adultsCount: 1,
            childrenCount: 0,
            infantsCount: 0,
            bookingMode: 'per_person',
            paymentMethod: 'cash_on_pickup',
            platformSettings: pricingSettings
          })
        : null;

      const privateBrk = hasPrivate
        ? computeAuthoritativeBookingBreakdown({
            item: it,
            audience: params.audience,
            tripDate: todayIso,
            adultsCount: 1,
            childrenCount: 0,
            infantsCount: 0,
            bookingMode: 'private_group',
            paymentMethod: 'cash_on_pickup',
            platformSettings: pricingSettings
          })
        : null;

      const primaryBrk =
        defaultMode === 'private_group' && privateBrk
          ? privateBrk
          : perPersonBrk ||
            privateBrk ||
            computeAuthoritativeBookingBreakdown({
              item: it,
              audience: params.audience,
              tripDate: todayIso,
              adultsCount: 1,
              childrenCount: 0,
              infantsCount: 0,
              bookingMode: 'per_person',
              paymentMethod: 'cash_on_pickup',
              platformSettings: pricingSettings
            });

      const activeDisc = findActiveSeasonalDiscount(it.seasonalDiscounts, todayIso, params.audience);
      const discountPct =
        primaryBrk.rawBase > 0 && primaryBrk.discountSaved > 0
          ? Math.round((primaryBrk.discountSaved / primaryBrk.rawBase) * 100)
          : activeDisc?.discountType === 'percentage'
            ? Number(currency === 'EGP' ? activeDisc.valueEGP : activeDisc.valueEUR) || 0
            : 0;

      const firstSlot = it.slots?.[0]?.timeLabel || '09:00 ص';
      const nearestDate = findNearestAvailableDate({
        item: it,
        slotLabel: firstSlot,
        maintenanceBlocks: safeBlocks,
        fromDateIso: todayIso
      });
      const seatsInfo = computeServerRemainingSeats({
        canonicalId: entry.canonicalId,
        itemName: it.name,
        item: it,
        tripDate: nearestDate,
        slotLabel: firstSlot,
        actBookings: safeActList,
        tripBookings: safeTripList,
        maintBlocks: safeBlocks
      });

      const durParts: string[] = [];
      if (it.duration?.days) durParts.push(`${it.duration.days} يوم`);
      if (it.duration?.hours) durParts.push(`${it.duration.hours} ساعة`);
      if (it.duration?.minutes) durParts.push(`${it.duration.minutes} دقيقة`);

      const imgObj =
        it.media?.find((m) => m.type === 'image' && (m.url || m.thumbnailUrl)) || it.media?.[0];
      const rv = reviewAgg.get(entry.catalogId) || reviewAgg.get(entry.canonicalId);

      return {
        catalogId: entry.catalogId,
        canonicalId: entry.canonicalId,
        kind: entry.kind,
        resaleSubscriberId: entry.resaleSubscriberId,
        isResellerItem: entry.isResellerItem,
        providerName: it.owner?.companyName || it.owner?.name || siteInfo.siteName,
        rawItem: it,
        title: it.name || '',
        description: it.summary || it.description || '',
        city: it.location?.city || '',
        category: it.categoryPath?.[it.categoryPath.length - 1] || it.primaryCategory || '',
        durationLabel: durParts.join(' · ') || '3 ساعات',
        imageUrl: imgObj?.thumbnailUrl || imgObj?.url || '',
        currency,
        rawUnitPrice: primaryBrk.rawBase,
        finalUnitPrice: primaryBrk.total,
        discountPercentApprox: discountPct,
        supportsPerPerson: hasPerPerson,
        supportsPrivateGroup: hasPrivate,
        privateRawPrice: privateBrk?.rawBase || 0,
        privateFinalPrice: privateBrk?.total || 0,
        privateMaxPax: hasPrivate ? resolvePrivateMaxPax(it, params.audience, it.maxPax || 10) : 0,
        nearestDate,
        remainingSeatsOnNearest: seatsInfo.remaining,
        slots: (it.slots || []).map((s) => s.timeLabel).filter(Boolean),
        minPax: Math.max(1, Number(it.minPax) || 1),
        minAge: Math.max(0, Number(it.safetyRules?.minAge) || 0),
        requiresTransfer: Boolean(it.logistics?.requiresTransfer),
        ratingAvg: rv && rv.count > 0 ? Number((rv.sum / rv.count).toFixed(1)) : 4.8,
        ratingCount: rv?.count || 0
      };
    });

    return {
      siteInfo,
      scopedCatalog,
      actBookings: safeActList,
      tripBookings: safeTripList,
      maintBlocks: safeBlocks,
      pricingSettings,
      todayIso
    };
  }

  function selectCompactCatalogShortlistForAi(
    catalog: ScopedAiCatalogItem[],
    queryText: string,
    focusedCatalogId?: string
  ): ScopedAiCatalogItem[] {
    if (catalog.length <= 14) return catalog;
    const q = queryText.toLowerCase();

    const wantsBudget = /(ارخص|أرخص|اقل سعر|أقل سعر|رخيص|ميزانية|اقتصادي|cheap|budget|lowest)/i.test(q);
    const wantsOffers = /(عرض|عروض|خصم|تخفيض|برومو|promo|offer|discount|deal)/i.test(q);
    const wantsPrivate = /(خاص|خاصة|يخت خاص|برايفت|private|charter)/i.test(q);
    const wantsTrip = /(رحلة|رحلات|trip|package)/i.test(q);
    const wantsTopRated = /(افضل|أفضل|اعلى تقييم|أعلى تقييم|ممتاز|best|top)/i.test(q);

    const cityHints: Array<[RegExp, string[]]> = [
      [/(غردق|hurghada)/i, ['الغردقة', 'hurghada']],
      [/(شرم|sharm)/i, ['شرم الشيخ', 'sharm']],
      [/(دهب|dahab)/i, ['دهب', 'dahab']],
      [/(مرسى علم|مرسي علم|marsa)/i, ['مرسى علم', 'marsa alam']],
      [/(اقصر|أقصر|luxor)/i, ['الأقصر', 'luxor']],
      [/(اسوان|أسوان|aswan)/i, ['أسوان', 'aswan']],
      [/(قاهرة|قاهره|cairo)/i, ['القاهرة', 'cairo']],
      [/(جونة|جونه|gouna)/i, ['الجونة', 'el gouna']],
      [/(سخنة|سخنه|sokhna)/i, ['العين السخنة', 'sokhna']]
    ];
    const matchedCities = cityHints
      .filter(([rx]) => rx.test(q))
      .flatMap(([, names]) => names.map((n) => n.toLowerCase()));

    const qTokens = q
      .split(/[\s,،.!؟?]+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 3);

    const scored = catalog.map((it) => {
      let score = 0;
      if (focusedCatalogId && (it.catalogId === focusedCatalogId || it.canonicalId === focusedCatalogId)) {
        score += 100;
      }
      const hay = `${it.title} ${it.city} ${it.category} ${it.description} ${it.providerName}`.toLowerCase();
      for (const tok of qTokens) {
        if (hay.includes(tok)) score += 6;
      }
      if (matchedCities.length > 0) {
        const cLow = it.city.toLowerCase();
        if (matchedCities.some((mc) => cLow.includes(mc))) score += 18;
      }
      if (wantsOffers && it.discountPercentApprox > 0) score += 14 + it.discountPercentApprox * 0.2;
      if (wantsPrivate && it.supportsPrivateGroup) score += 14;
      if (wantsTrip && it.kind === 'trip') score += 10;
      if (wantsTopRated) score += it.ratingAvg * 2;
      if (wantsBudget && it.finalUnitPrice > 0) {
        score += Math.max(0, 20 - it.finalUnitPrice / 200);
      }
      if (it.discountPercentApprox > 0) score += 2;
      if (it.remainingSeatsOnNearest > 0) score += 1;
      return { it, score };
    });

    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (wantsBudget) return a.it.finalUnitPrice - b.it.finalUnitPrice;
      return b.it.ratingAvg - a.it.ratingAvg;
    });

    return scored.slice(0, 12).map((s) => s.it);
  }

  app.post('/api/public/ai-concierge', async (req, res) => {
    try {
      const rawBody = (req.body ?? {}) as Record<string, unknown>;
      // Explicitly strip any raw card fields if somehow passed
      delete rawBody.cardNumber;
      delete rawBody.cardCvv;
      delete rawBody.cardExpiry;

      const message = typeof rawBody.message === 'string' ? rawBody.message.trim().slice(0, 1200) : '';
      if (!message) {
        res.status(400).json({ error: 'يرجى كتابة سؤالك أو طلبك أولاً.' });
        return;
      }

      const lang: 'ar' | 'en' | 'de' | 'ru' =
        rawBody.lang === 'en' || rawBody.lang === 'de' || rawBody.lang === 'ru'
          ? rawBody.lang
          : 'ar';

      if (containsSensitiveCardDataServer(message)) {
        res.json({
          replyText:
            lang === 'ar'
              ? 'لحماية بياناتك المالية، يرجى عدم كتابة رقم البطاقة البنكية أو رمز الأمان (CVV) داخل المحادثة. يمكنك اختيار النشاط والموعد هنا وسأوجّهك تلقائياً إلى نموذج الدفع الآمن لإدخال البطاقة بشكل محمي.'
              : 'For your financial security, please never share credit card numbers or CVV codes in chat. I will prepare your booking details and route you safely to the secure checkout card form.',
          action: 'none',
          recommendedExperiences: [],
          securityBlockedCardInput: true
        });
        return;
      }

      const customerScope = rawBody.customerScope === 'company' ? 'company' : 'platform';
      const companyId =
        typeof rawBody.registeredCompanyId === 'string' && rawBody.registeredCompanyId.trim()
          ? rawBody.registeredCompanyId.trim()
          : typeof rawBody.previewOwnerId === 'string' && rawBody.previewOwnerId !== 'platform'
            ? rawBody.previewOwnerId.trim()
            : '';
      const companyName =
        typeof rawBody.registeredCompanyName === 'string'
          ? rawBody.registeredCompanyName.trim()
          : '';
      const registrationSource =
        rawBody.registrationSource === 'booking_clerk' ? 'booking_clerk' : 'company_page';
      const customerNationality =
        typeof rawBody.customerNationality === 'string' ? rawBody.customerNationality.trim() : '';
      const audience: 'egyptian' | 'foreigner' = customerNationality
        ? isEgyptianNationalityServer(customerNationality)
          ? 'egyptian'
          : 'foreigner'
        : rawBody.customerType === 'foreigner'
          ? 'foreigner'
          : 'egyptian';

      const ctx = await loadScopedAiContextServer({
        customerScope,
        companyId,
        companyName,
        registrationSource,
        audience
      });

      if (ctx.siteInfo.aiMode === 'off') {
        res.status(403).json({
          error:
            lang === 'ar'
              ? 'المساعد الذكي غير مفعّل حالياً من إعدادات صاحب الموقع.'
              : 'The AI assistant is currently disabled by this storefront owner.',
          aiDisabled: true
        });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            lang === 'ar'
              ? 'مفتاح خدمة الذكاء الاصطناعي غير متوفر على الخادم حالياً.'
              : 'AI service API key is not configured on the server.'
        });
        return;
      }

      const historyRaw = Array.isArray(rawBody.history) ? rawBody.history.slice(-6) : [];
      const historyLines = historyRaw
        .map((h) => {
          if (!h || typeof h !== 'object') return null;
          const rec = h as { role?: unknown; text?: unknown };
          const text = typeof rec.text === 'string' ? rec.text.trim().slice(0, 500) : '';
          if (!text || containsSensitiveCardDataServer(text)) return null;
          return {
            role: rec.role === 'assistant' ? ('model' as const) : ('user' as const),
            parts: [{ text }]
          };
        })
        .filter((x): x is { role: 'user' | 'model'; parts: Array<{ text: string }> } => Boolean(x));

      const focusedCatalogId =
        typeof rawBody.focusedActivityId === 'string' ? rawBody.focusedActivityId.trim() : '';
      const combinedQuery = `${historyRaw
        .slice(-2)
        .map((h) => (h && typeof h === 'object' ? String((h as { text?: unknown }).text || '') : ''))
        .join(' ')} ${message}`;

      const shortlist = selectCompactCatalogShortlistForAi(
        ctx.scopedCatalog,
        combinedQuery,
        focusedCatalogId
      );

      const compactCatalogJson = shortlist.map((s) => ({
        id: s.catalogId,
        kind: s.kind,
        title: s.title,
        city: s.city,
        cat: s.category,
        dur: s.durationLabel,
        cur: s.currency,
        price: s.finalUnitPrice,
        origPrice: s.rawUnitPrice !== s.finalUnitPrice ? s.rawUnitPrice : undefined,
        discPct: s.discountPercentApprox > 0 ? s.discountPercentApprox : undefined,
        privPrice: s.supportsPrivateGroup ? s.privateFinalPrice : undefined,
        privMax: s.supportsPrivateGroup ? s.privateMaxPax : undefined,
        rating: s.ratingAvg,
        nextDate: s.nearestDate,
        seatsLeft: s.remainingSeatsOnNearest,
        slots: s.slots.slice(0, 4),
        minPax: s.minPax,
        minAge: s.minAge > 0 ? s.minAge : undefined,
        pickup: s.requiresTransfer,
        provider: s.providerName
      }));

      const activePromos = PROMO_CODE_CATALOG.filter((p) => {
        const audOk = audience === 'egyptian' ? p.appliesToEgyptian : p.appliesToForeigner;
        return audOk && (!p.endDate || ctx.todayIso <= p.endDate);
      }).map((p) => ({
        code: p.code,
        title: lang === 'ar' ? p.titleAr : p.titleEn,
        minGuests: p.minGuests || 1
      }));

      const knownCustomerName =
        typeof rawBody.customerName === 'string' ? rawBody.customerName.trim() : '';
      const knownCustomerPhone =
        typeof rawBody.customerPhone === 'string' ? rawBody.customerPhone.trim() : '';

      const langLabel =
        lang === 'ar' ? 'Arabic' : lang === 'de' ? 'German' : lang === 'ru' ? 'Russian' : 'English';

      const bookingCapabilitiesInstruction =
        ctx.siteInfo.aiMode === 'advisory_and_booking'
          ? `Booking Mode ENABLED ("advisory_and_booking"):
- When the customer asks to book an activity/trip or expresses clear intent to reserve, use action="prepare_booking" (or action="handoff_card_checkout" if they want to pay by online credit card).
- Fill bookingDraft with catalogId (MUST be an exact "id" from the shortlist), tripDate (YYYY-MM-DD >= ${ctx.todayIso}, default to nextDate if unspecified), slotLabel (from slots array), bookingMode ("per_person" or "private_group"), adultsCount (default 2 unless stated), childrenCount (default 0), infantsCount (default 0), paymentMethod ("cash_on_pickup" | "deposit" | "online_card" — default "cash_on_pickup" if unspecified), requiresPickup, pickupLocation, promoCode (if mentioned or suitable from activePromos), customerName, customerPhone.
- SECURITY RULE: NEVER ask for credit card numbers, CVV, or expiry in chat! If the customer wants card payment ("online_card"), set action="handoff_card_checkout" and explain you will transfer them to the secure checkout card form.`
          : `Advisory Mode ONLY ("advisory_only"):
- Do NOT execute or prepare direct chat bookings. Answer questions, compare offers/prices/availability, and recommend experiences using action="recommend" or action="open_experience". Tell the customer kindly to click "عرض التفاصيل / احجز الآن" on any recommended card to complete booking.`;

      const systemInstruction = [
        `You are "${ctx.siteInfo.assistantName}", an expert tourism concierge for "${ctx.siteInfo.siteName}".`,
        `Reply strictly in ${langLabel}. Keep answers concise, clear, accurate, and warm.`,
        `Scope: ${customerScope === 'company' ? `Company Storefront (${ctx.siteInfo.siteName})` : 'Unified Platform Marketplace'} · Customer Currency: ${audience === 'egyptian' ? 'EGP (Egyptian tier)' : 'EUR (International tier)'} · Today: ${ctx.todayIso}.`,
        ctx.siteInfo.customInstructions
          ? `Storefront Owner Instructions: ${ctx.siteInfo.customInstructions}`
          : '',
        ctx.siteInfo.cancellationPolicySummary
          ? `Cancellation Policy: ${ctx.siteInfo.cancellationPolicySummary}`
          : '',
        bookingCapabilitiesInstruction,
        `CRITICAL GROUNDING RULES:`,
        `1. Only recommend or quote prices/titles/IDs that appear in the SERVER_FILTERED_CATALOG below. Never invent experiences, discounts, or promo codes.`,
        `2. If customer asks for options not found in SERVER_FILTERED_CATALOG (total scoped catalog size: ${ctx.scopedCatalog.length}), honestly state what is available from the catalog.`,
        `3. Known customer profile: name="${knownCustomerName || 'غير مسجل'}", phone="${knownCustomerPhone || 'غير مسجل'}".`,
        `4. Active Promo Codes: ${JSON.stringify(activePromos)}`,
        `SERVER_FILTERED_CATALOG (${compactCatalogJson.length} items): ${JSON.stringify(compactCatalogJson)}`
      ]
        .filter(Boolean)
        .join('\n');

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          replyText: { type: Type.STRING },
          action: {
            type: Type.STRING,
            enum: [
              'none',
              'recommend',
              'open_experience',
              'prepare_booking',
              'handoff_card_checkout'
            ]
          },
          recommendedCatalogIds: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          },
          openCatalogId: { type: Type.STRING },
          bookingDraft: {
            type: Type.OBJECT,
            properties: {
              catalogId: { type: Type.STRING },
              tripDate: { type: Type.STRING },
              slotLabel: { type: Type.STRING },
              bookingMode: { type: Type.STRING, enum: ['per_person', 'private_group'] },
              adultsCount: { type: Type.INTEGER },
              childrenCount: { type: Type.INTEGER },
              infantsCount: { type: Type.INTEGER },
              paymentMethod: {
                type: Type.STRING,
                enum: ['cash_on_pickup', 'deposit', 'online_card']
              },
              requiresPickup: { type: Type.BOOLEAN },
              pickupLocation: { type: Type.STRING },
              promoCode: { type: Type.STRING },
              customerName: { type: Type.STRING },
              customerPhone: { type: Type.STRING }
            }
          }
        },
        required: ['replyText', 'action', 'recommendedCatalogIds']
      };

      const contents = [
        ...historyLines,
        { role: 'user' as const, parts: [{ text: message }] }
      ];

      const aiRes = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }
        }
      });

      const rawText = aiRes.text || '{}';
      let parsedAi: {
        replyText?: string;
        action?: string;
        recommendedCatalogIds?: string[];
        openCatalogId?: string;
        bookingDraft?: Record<string, unknown>;
      } = {};
      try {
        parsedAi = JSON.parse(rawText);
      } catch {
        parsedAi = { replyText: rawText, action: 'none', recommendedCatalogIds: [] };
      }

      const catalogMap = new Map(ctx.scopedCatalog.map((c) => [c.catalogId, c]));
      const recIds = Array.isArray(parsedAi.recommendedCatalogIds)
        ? parsedAi.recommendedCatalogIds.filter((id) => catalogMap.has(id)).slice(0, 4)
        : [];

      const recommendedExperiences = recIds
        .map((id) => catalogMap.get(id)!)
        .map((c) => ({
          catalogId: c.catalogId,
          kind: c.kind,
          title: c.title,
          city: c.city,
          durationLabel: c.durationLabel,
          imageUrl: c.imageUrl,
          currency: c.currency,
          rawUnitPrice: c.rawUnitPrice,
          finalUnitPrice: c.finalUnitPrice,
          discountPercentApprox: c.discountPercentApprox,
          supportsPrivateGroup: c.supportsPrivateGroup,
          privateFinalPrice: c.privateFinalPrice,
          nearestDate: c.nearestDate,
          remainingSeats: c.remainingSeatsOnNearest,
          ratingAvg: c.ratingAvg,
          providerName: c.providerName
        }));

      let effectiveAction = parsedAi.action || 'none';
      if (
        ctx.siteInfo.aiMode !== 'advisory_and_booking' &&
        (effectiveAction === 'prepare_booking' || effectiveAction === 'handoff_card_checkout')
      ) {
        effectiveAction = recommendedExperiences.length > 0 ? 'recommend' : 'none';
      }

      const openCatalogId =
        parsedAi.openCatalogId && catalogMap.has(parsedAi.openCatalogId)
          ? parsedAi.openCatalogId
          : undefined;

      // Authoritative Server Validation for prepared booking
      let preparedBooking: Record<string, unknown> | null = null;
      if (
        ctx.siteInfo.aiMode === 'advisory_and_booking' &&
        (effectiveAction === 'prepare_booking' || effectiveAction === 'handoff_card_checkout') &&
        parsedAi.bookingDraft &&
        typeof parsedAi.bookingDraft === 'object'
      ) {
        const d = parsedAi.bookingDraft;
        const targetId = String(d.catalogId || openCatalogId || recIds[0] || '').trim();
        const targetCatalog = catalogMap.get(targetId);

        if (targetCatalog) {
          let tripDate =
            typeof d.tripDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.tripDate.trim())
              ? d.tripDate.trim()
              : targetCatalog.nearestDate;
          if (tripDate < ctx.todayIso) tripDate = targetCatalog.nearestDate;

          const matchedSlot =
            (typeof d.slotLabel === 'string' &&
              targetCatalog.rawItem.slots?.find((s) => s.timeLabel === d.slotLabel)) ||
            targetCatalog.rawItem.slots?.[0];
          const slotLabel = matchedSlot?.timeLabel || targetCatalog.slots[0] || '09:00 ص';

          const reqBookingMode: 'per_person' | 'private_group' =
            d.bookingMode === 'private_group' && targetCatalog.supportsPrivateGroup
              ? 'private_group'
              : targetCatalog.supportsPerPerson
                ? 'per_person'
                : targetCatalog.supportsPrivateGroup
                  ? 'private_group'
                  : 'per_person';

          const adultsCount = Math.max(1, Math.min(40, Math.round(Number(d.adultsCount) || 2)));
          const childrenCount = Math.max(0, Math.min(20, Math.round(Number(d.childrenCount) || 0)));
          const infantsCount = Math.max(0, Math.min(10, Math.round(Number(d.infantsCount) || 0)));
          const totalPaying = adultsCount + childrenCount;

          const paymentMethod: 'cash_on_pickup' | 'deposit' | 'online_card' =
            d.paymentMethod === 'online_card' || effectiveAction === 'handoff_card_checkout'
              ? 'online_card'
              : d.paymentMethod === 'deposit'
                ? 'deposit'
                : 'cash_on_pickup';

          const seatsCheck = computeServerRemainingSeats({
            canonicalId: targetCatalog.canonicalId,
            itemName: targetCatalog.title,
            item: targetCatalog.rawItem,
            tripDate,
            slotLabel,
            actBookings: ctx.actBookings,
            tripBookings: ctx.tripBookings,
            maintBlocks: ctx.maintBlocks
          });

          let availabilityError: string | null = null;
          if (!seatsCheck.opOk) {
            availabilityError = `الموعد المختار لا يعمل في يوم ${tripDate}. أقرب يوم متاح هو ${targetCatalog.nearestDate}.`;
          } else if (seatsCheck.blockedResource) {
            availabilityError = `المعدة «${seatsCheck.blockedResource}» في صيانة مجدولة بتاريخ ${tripDate}.`;
          } else if (reqBookingMode === 'private_group') {
            if (totalPaying > targetCatalog.privateMaxPax) {
              availabilityError = `الحد الأقصى للحجز الخاص هو ${targetCatalog.privateMaxPax} أفراد.`;
            } else if (seatsCheck.remaining <= 0) {
              availabilityError = `هذا الموعد مكتمل السعة بتاريخ ${tripDate}.`;
            }
          } else {
            if (totalPaying > seatsCheck.remaining) {
              availabilityError = `العدد المطلوب (${totalPaying}) يتجاوز المقاعد المتبقية (${seatsCheck.remaining}) في ${tripDate}.`;
            } else if (totalPaying < targetCatalog.minPax) {
              availabilityError = `الحد الأدنى لهذا النشاط هو ${targetCatalog.minPax} أفراد.`;
            }
          }

          const rawPromo = typeof d.promoCode === 'string' ? d.promoCode.trim().toUpperCase() : '';
          const promoCheck = rawPromo
            ? validatePromoCodeForBooking({
                code: rawPromo,
                dateIso: tripDate,
                audience,
                payingGuests: reqBookingMode === 'private_group' ? Math.max(1, totalPaying) : totalPaying
              })
            : { valid: false, promo: undefined };

          const breakdown = computeAuthoritativeBookingBreakdown({
            item: targetCatalog.rawItem,
            audience,
            tripDate,
            adultsCount,
            childrenCount,
            infantsCount,
            bookingMode: reqBookingMode,
            promoCode: promoCheck.valid ? promoCheck.promo?.code : undefined,
            selectedAddons: [],
            paymentMethod,
            platformSettings: ctx.pricingSettings
          });

          const resolvedCustName =
            (typeof d.customerName === 'string' && d.customerName.trim()) || knownCustomerName;
          const resolvedCustPhone =
            (typeof d.customerPhone === 'string' && d.customerPhone.trim()) || knownCustomerPhone;
          const missingCustomerFields: string[] = [];
          if (!resolvedCustName) missingCustomerFields.push('customerName');
          if (!resolvedCustPhone) missingCustomerFields.push('customerPhone');

          const requiresPickup =
            typeof d.requiresPickup === 'boolean' ? d.requiresPickup : targetCatalog.requiresTransfer;
          const pickupLocation =
            typeof d.pickupLocation === 'string' && d.pickupLocation.trim()
              ? d.pickupLocation.trim()
              : '';

          const handoffMode =
            paymentMethod === 'online_card'
              ? 'card_checkout_form'
              : availabilityError || missingCustomerFields.length > 0
                ? 'collect_details'
                : 'ai_confirm_button';

          if (paymentMethod === 'online_card') {
            effectiveAction = 'handoff_card_checkout';
          }

          preparedBooking = {
            catalogId: targetCatalog.catalogId,
            canonicalActivityId: targetCatalog.canonicalId,
            resaleSubscriberId: targetCatalog.resaleSubscriberId,
            entityKind: targetCatalog.kind,
            title: targetCatalog.title,
            city: targetCatalog.city,
            imageUrl: targetCatalog.imageUrl,
            tripDate,
            slotLabel,
            bookingMode: breakdown.bookingMode,
            adultsCount,
            childrenCount,
            infantsCount,
            requiresPickup,
            pickupLocation,
            paymentMethod,
            customerName: resolvedCustName,
            customerPhone: resolvedCustPhone,
            promoCode: breakdown.appliedPromo?.code || undefined,
            promoTitle: breakdown.appliedPromo
              ? lang === 'ar'
                ? breakdown.appliedPromo.titleAr
                : breakdown.appliedPromo.titleEn
              : undefined,
            remainingSeats: seatsCheck.remaining,
            availabilityOk: !availabilityError,
            availabilityError,
            missingCustomerFields,
            handoffMode,
            pricingBreakdown: {
              currency: breakdown.currency,
              rawBase: breakdown.rawBase,
              discountedBase: breakdown.discountedBase,
              discountSaved: breakdown.discountSaved,
              promoSaved: breakdown.promoSaved,
              fee: breakdown.fee,
              tax: breakdown.tax,
              total: breakdown.total,
              depositAmount: breakdown.depositAmount,
              remainingAmount: breakdown.remainingAmount
            }
          };
        }
      }

      res.json({
        replyText: parsedAi.replyText || '',
        action: effectiveAction,
        aiMode: ctx.siteInfo.aiMode,
        assistantName: ctx.siteInfo.assistantName,
        recommendedExperiences,
        openCatalogId,
        preparedBooking,
        filteredCatalogCount: shortlist.length,
        totalScopedCount: ctx.scopedCatalog.length
      });
    } catch (err) {
      console.error('POST /api/public/ai-concierge failed:', err);
      res.status(500).json({ error: 'تعذر التواصل مع المساعد الذكي الآن. يرجى المحاولة لاحقاً.' });
    }
  });

  app.post('/api/public/ai-concierge/confirm-booking', async (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      // Safety: online card payments MUST go through the storefront's secure checkout card form
      if (body.paymentMethod === 'online_card') {
        res.status(400).json({
          error:
            'لحماية بيانات البطاقة، الدفع الإلكتروني بالبطاقة يتم فقط عبر صفحة الدفع الآمنة وليس من خلال المساعد الذكي.'
        });
        return;
      }

      const customerScope = body.customerScope === 'company' ? 'company' : 'platform';
      const companyId =
        typeof body.registeredCompanyId === 'string' && body.registeredCompanyId.trim()
          ? body.registeredCompanyId.trim()
          : typeof body.previewOwnerId === 'string' && body.previewOwnerId !== 'platform'
            ? body.previewOwnerId.trim()
            : '';
      const companyName =
        typeof body.registeredCompanyName === 'string' ? body.registeredCompanyName.trim() : '';
      const registrationSource =
        body.registrationSource === 'booking_clerk' ? 'booking_clerk' : 'company_page';

      const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
      const customerPhone = typeof body.customerPhone === 'string' ? body.customerPhone.trim() : '';
      const customerNationality =
        typeof body.customerNationality === 'string' ? body.customerNationality.trim() : '';
      const audience: 'egyptian' | 'foreigner' = customerNationality
        ? isEgyptianNationalityServer(customerNationality)
          ? 'egyptian'
          : 'foreigner'
        : body.customerType === 'foreigner'
          ? 'foreigner'
          : 'egyptian';

      const catalogId = typeof body.catalogId === 'string' ? body.catalogId.trim() : '';
      const tripDate = typeof body.tripDate === 'string' ? body.tripDate.trim() : '';
      const slotLabel =
        typeof body.slotLabel === 'string' && body.slotLabel.trim()
          ? body.slotLabel.trim()
          : '09:00 ص';
      const bookingMode: 'per_person' | 'private_group' =
        body.bookingMode === 'private_group' ? 'private_group' : 'per_person';
      const paymentMethod: 'cash_on_pickup' | 'deposit' =
        body.paymentMethod === 'deposit' ? 'deposit' : 'cash_on_pickup';
      const adultsCount = Math.max(1, Math.min(40, Math.round(Number(body.adultsCount) || 1)));
      const childrenCount = Math.max(0, Math.min(20, Math.round(Number(body.childrenCount) || 0)));
      const infantsCount = Math.max(0, Math.min(10, Math.round(Number(body.infantsCount) || 0)));
      const promoCode = typeof body.promoCode === 'string' ? body.promoCode.trim() : '';
      const requiresPickup = Boolean(body.requiresPickup);
      const pickupLocation =
        typeof body.pickupLocation === 'string' ? body.pickupLocation.trim() : '';

      if (!customerName || !customerPhone || !catalogId) {
        res.status(400).json({ error: 'يرجى استكمال الاسم ورقم الهاتف وتحديد النشاط.' });
        return;
      }

      const todayIso = new Date().toISOString().split('T')[0];
      if (!tripDate || tripDate < todayIso) {
        res.status(400).json({ error: 'يرجى اختيار تاريخ سارٍ للموعد.' });
        return;
      }

      const result = await enqueueActivitiesDbMutation(async () => {
        const ctx = await loadScopedAiContextServer({
          customerScope,
          companyId,
          companyName,
          registrationSource,
          audience
        });

        if (ctx.siteInfo.aiMode !== 'advisory_and_booking') {
          return {
            status: 403 as const,
            error: 'الحجز التلقائي عبر الذكاء الاصطناعي غير مفعّل في إعدادات هذا الموقع.'
          };
        }

        const targetCatalog = ctx.scopedCatalog.find(
          (c) => c.catalogId === catalogId || c.canonicalId === catalogId
        );
        if (!targetCatalog) {
          return {
            status: 404 as const,
            error: 'لم يتم العثور على هذا النشاط ضمن نطاق المتجر الحالي.'
          };
        }

        const seatsCheck = computeServerRemainingSeats({
          canonicalId: targetCatalog.canonicalId,
          itemName: targetCatalog.title,
          item: targetCatalog.rawItem,
          tripDate,
          slotLabel,
          actBookings: ctx.actBookings,
          tripBookings: ctx.tripBookings,
          maintBlocks: ctx.maintBlocks
        });

        if (!seatsCheck.opOk) {
          return {
            status: 400 as const,
            error: `هذا الموعد لا يعمل يوم ${tripDate}. يرجى اختيار يوم تشغيل متاح.`
          };
        }
        if (seatsCheck.blockedResource) {
          return {
            status: 400 as const,
            error: `المعدة «${seatsCheck.blockedResource}» في صيانة مجدولة بتاريخ ${tripDate}.`
          };
        }

        const totalPaying = adultsCount + childrenCount;
        if (bookingMode === 'private_group') {
          if (totalPaying > targetCatalog.privateMaxPax) {
            return {
              status: 400 as const,
              error: `الحد الأقصى للحجز الخاص هو ${targetCatalog.privateMaxPax} أفراد.`
            };
          }
          if (seatsCheck.remaining <= 0) {
            return {
              status: 400 as const,
              error: 'هذا الموعد مكتمل السعة ولا يقبل حجوزات إضافية.'
            };
          }
        } else {
          if (totalPaying > seatsCheck.remaining) {
            return {
              status: 400 as const,
              error: `العدد المطلوب (${totalPaying}) يتجاوز المقاعد المتبقية (${seatsCheck.remaining}).`
            };
          }
          if (totalPaying < targetCatalog.minPax) {
            return {
              status: 400 as const,
              error: `الحد الأدنى لهذا النشاط هو ${targetCatalog.minPax} أفراد.`
            };
          }
        }

        const breakdown = computeAuthoritativeBookingBreakdown({
          item: targetCatalog.rawItem,
          audience,
          tripDate,
          adultsCount,
          childrenCount,
          infantsCount,
          bookingMode,
          promoCode,
          selectedAddons: [],
          paymentMethod,
          platformSettings: ctx.pricingSettings
        });

        const totalEGP = breakdown.currency === 'EGP' ? breakdown.total : 0;
        const totalEUR = breakdown.currency === 'EUR' ? breakdown.total : 0;
        const depositEGP = breakdown.currency === 'EGP' ? breakdown.depositAmount : 0;
        const depositEUR = breakdown.currency === 'EUR' ? breakdown.depositAmount : 0;
        const remainingEGP = breakdown.currency === 'EGP' ? breakdown.remainingAmount : 0;
        const remainingEUR = breakdown.currency === 'EUR' ? breakdown.remainingAmount : 0;
        const promoDiscountEGP = breakdown.currency === 'EGP' ? breakdown.promoSaved : 0;
        const promoDiscountEUR = breakdown.currency === 'EUR' ? breakdown.promoSaved : 0;
        const paymentStatus = paymentMethod === 'deposit' ? 'deposit' : 'pending';

        if (targetCatalog.kind === 'trip') {
          const tripBookingCode = `TR-${Math.floor(1000 + Math.random() * 8999)}`;
          const newTripBooking = {
            id: `ai-trp-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
            bookingCode: tripBookingCode,
            activityId: targetCatalog.canonicalId,
            ...(targetCatalog.resaleSubscriberId
              ? { resaleSubscriberId: targetCatalog.resaleSubscriberId }
              : {}),
            tripTitle: targetCatalog.title,
            tripType: breakdown.bookingMode === 'private_group' ? 'private_charter' : 'group_trip',
            linkedActivities: [targetCatalog.title],
            departureDate: tripDate,
            departureTime: slotLabel,
            customerName,
            customerPhone,
            customerType: audience,
            adultsCount,
            childrenCount,
            infantsCount,
            totalPriceEGP: totalEGP,
            totalPriceEUR: totalEUR,
            paymentMethod,
            paymentStatus,
            bookingMode: breakdown.bookingMode,
            promoCode: breakdown.appliedPromo?.code,
            promoDiscountEGP,
            promoDiscountEUR,
            depositAmountEGP: depositEGP,
            depositAmountEUR: depositEUR,
            remainingAmountEGP: remainingEGP,
            remainingAmountEUR: remainingEUR,
            transportInfo: pickupLocation || 'حضور ذاتي لموقع التجمع',
            status: 'pending_approval',
            bookingSource: 'ai_concierge',
            createdAt: 'الآن (حجز عبر المساعد الذكي)'
          };
          await writeDomainStore('bookings_trips', [newTripBooking, ...ctx.tripBookings]);
          return {
            status: 201 as const,
            entityKind: 'trip' as const,
            tripBooking: newTripBooking
          };
        }

        const newBooking = {
          id: `ai-req-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
          bookingCode: `ZN-${Math.floor(10000 + Math.random() * 89999)}`,
          activityId: targetCatalog.canonicalId,
          ...(targetCatalog.resaleSubscriberId
            ? { resaleSubscriberId: targetCatalog.resaleSubscriberId }
            : {}),
          activityName: targetCatalog.title,
          slotLabel,
          tripDate,
          customerName,
          customerPhone,
          customerType: audience,
          ...(customerNationality ? { customerNationality } : {}),
          customerScope,
          registeredCompanyId: customerScope === 'company' ? companyId || undefined : undefined,
          registeredCompanyName: customerScope === 'company' ? companyName || undefined : undefined,
          adultsCount,
          childrenCount,
          infantsCount,
          totalPriceEGP: totalEGP,
          totalPriceEUR: totalEUR,
          requiresPickup,
          pickupLocation: pickupLocation || (requiresPickup ? 'سيتم التنسيق عبر الهاتف' : 'حضور ذاتي لموقع النشاط'),
          deadlineMinutesRemaining: (targetCatalog.rawItem.approvalDeadlineHours || 4) * 60,
          status: 'pending_approval',
          paymentMethod,
          paymentStatus,
          bookingMode: breakdown.bookingMode,
          promoCode: breakdown.appliedPromo?.code,
          promoDiscountEGP,
          promoDiscountEUR,
          depositAmountEGP: depositEGP,
          depositAmountEUR: depositEUR,
          remainingAmountEGP: remainingEGP,
          remainingAmountEUR: remainingEUR,
          entityKind: 'activity',
          bookingSource: 'ai_concierge',
          createdAt: 'الآن (حجز عبر المساعد الذكي)'
        };
        await writeDomainStore('bookings_activities', [newBooking, ...ctx.actBookings]);
        return {
          status: 201 as const,
          entityKind: 'activity' as const,
          booking: newBooking
        };
      });

      if ('error' in result) {
        res.status(result.status).json({ error: result.error });
        return;
      }

      if (result.entityKind === 'trip') {
        res.status(201).json({
          entityKind: 'trip',
          tripBooking: result.tripBooking,
          booking: result.tripBooking
        });
        return;
      }
      res.status(201).json({ entityKind: 'activity', booking: result.booking });
    } catch (err) {
      console.error('POST /api/public/ai-concierge/confirm-booking failed:', err);
      res.status(500).json({ error: 'تعذر تأكيد الحجز عبر المساعد الذكي.' });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
