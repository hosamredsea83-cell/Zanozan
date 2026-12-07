import type { PricingPropertyItem } from '../types/activity';
import type { Asset } from '../components/shared';
import type { MasterAddonItem } from '../types/addon';
import type { UserFavoritesData } from '../types/favorites';
import type { CustomerSupportInquiry } from '../types/support';
import type {
  StoredChannelItem,
  StoredDurationPreset,
  StoredPricingPackage,
  StoredStatusOption
} from '../components/reference/creation/creationReferenceData';
import {
  CREATION_EDITOR_PRESETS_STORE_NAME,
  MASTER_ADDONS_STORE_NAME,
  PRICING_PROPERTIES_STORE_NAME,
  SUPPORT_INQUIRIES_STORE_NAME,
  USER_FAVORITES_STORE_NAME,
  idbReadStoreAll,
  idbReplaceStoreAll
} from './unifiedLocalDb';

export interface CreationEditorPresetsRecord {
  id: 'activity' | 'trip';
  statuses: StoredStatusOption[];
  customChannels: StoredChannelItem[];
  durations: StoredDurationPreset[];
  pricingPackages: StoredPricingPackage[];
  mediaLibrary: Asset[];
  updatedAt: string;
}

export interface StoredUserFavoritesRow {
  userId: string;
  data: UserFavoritesData;
  updatedAt: string;
}

const LS_PRICING_PROPERTIES_KEY = 'sanosa_pricing_properties_v1';
const LS_SUPPORT_INQUIRIES_KEY = 'sanosa_support_inquiries_v1';
const LS_CREATION_PRESETS_KEY = 'sanosa_creation_editor_presets_v1';
const LS_USER_FAVORITES_FALLBACK = 'zanoza_user_favorites_v1';
const LS_MASTER_ADDONS_FALLBACK = 'zanoza_master_addons_v6';

function readJsonStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

// ---------------------------------------------------------------------------
// 1. Pricing Properties (خصائص السعر)
// ---------------------------------------------------------------------------
export async function loadPricingPropertiesFromDb(
  seedDefaults: PricingPropertyItem[]
): Promise<PricingPropertyItem[]> {
  const fromIdb = await idbReadStoreAll<PricingPropertyItem>(PRICING_PROPERTIES_STORE_NAME);
  if (fromIdb.length > 0) {
    const sorted = [...fromIdb].sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
    writeJsonStorage(LS_PRICING_PROPERTIES_KEY, sorted);
    return sorted;
  }
  const fromLs = readJsonStorage<PricingPropertyItem[]>(LS_PRICING_PROPERTIES_KEY, []);
  if (Array.isArray(fromLs) && fromLs.length > 0) {
    await idbReplaceStoreAll(PRICING_PROPERTIES_STORE_NAME, fromLs);
    return fromLs;
  }
  await idbReplaceStoreAll(PRICING_PROPERTIES_STORE_NAME, seedDefaults);
  writeJsonStorage(LS_PRICING_PROPERTIES_KEY, seedDefaults);
  return seedDefaults;
}

export async function savePricingPropertiesToDb(items: PricingPropertyItem[]): Promise<void> {
  writeJsonStorage(LS_PRICING_PROPERTIES_KEY, items);
  await idbReplaceStoreAll(PRICING_PROPERTIES_STORE_NAME, items);
}

// ---------------------------------------------------------------------------
// 2. Master Addons Catalog (مكتبة الإضافات المركزية)
// ---------------------------------------------------------------------------
export async function loadMasterAddonsFromDb(
  seedDefaults: MasterAddonItem[]
): Promise<MasterAddonItem[]> {
  const fromIdb = await idbReadStoreAll<MasterAddonItem>(MASTER_ADDONS_STORE_NAME);
  if (fromIdb.length > 0) {
    writeJsonStorage(LS_MASTER_ADDONS_FALLBACK, fromIdb);
    return fromIdb;
  }
  const fromLs = readJsonStorage<MasterAddonItem[]>(LS_MASTER_ADDONS_FALLBACK, []);
  if (Array.isArray(fromLs) && fromLs.length > 0) {
    await idbReplaceStoreAll(MASTER_ADDONS_STORE_NAME, fromLs);
    return fromLs;
  }
  await idbReplaceStoreAll(MASTER_ADDONS_STORE_NAME, seedDefaults);
  writeJsonStorage(LS_MASTER_ADDONS_FALLBACK, seedDefaults);
  return seedDefaults;
}

export async function saveMasterAddonsToDb(items: MasterAddonItem[]): Promise<void> {
  writeJsonStorage(LS_MASTER_ADDONS_FALLBACK, items);
  await idbReplaceStoreAll(MASTER_ADDONS_STORE_NAME, items);
}

// ---------------------------------------------------------------------------
// 3. User Favorites & Folders (مفضلة المستخدمين والمجلدات)
// ---------------------------------------------------------------------------
export async function loadUserFavoritesFromDb(): Promise<Record<string, UserFavoritesData>> {
  const rows = await idbReadStoreAll<StoredUserFavoritesRow>(USER_FAVORITES_STORE_NAME);
  if (rows.length > 0) {
    const map: Record<string, UserFavoritesData> = {};
    for (const r of rows) {
      if (r?.userId && r.data) {
        map[r.userId] = r.data;
      }
    }
    writeJsonStorage(LS_USER_FAVORITES_FALLBACK, map);
    return map;
  }
  const fromLs = readJsonStorage<Record<string, UserFavoritesData>>(LS_USER_FAVORITES_FALLBACK, {});
  if (fromLs && typeof fromLs === 'object' && Object.keys(fromLs).length > 0) {
    const now = new Date().toISOString();
    const toStore: StoredUserFavoritesRow[] = Object.entries(fromLs).map(([userId, data]) => ({
      userId,
      data,
      updatedAt: now
    }));
    await idbReplaceStoreAll(USER_FAVORITES_STORE_NAME, toStore);
  }
  return fromLs || {};
}

export async function saveUserFavoritesToDb(
  map: Record<string, UserFavoritesData>
): Promise<void> {
  writeJsonStorage(LS_USER_FAVORITES_FALLBACK, map);
  const now = new Date().toISOString();
  const rows: StoredUserFavoritesRow[] = Object.entries(map).map(([userId, data]) => ({
    userId,
    data,
    updatedAt: now
  }));
  await idbReplaceStoreAll(USER_FAVORITES_STORE_NAME, rows);
}

// ---------------------------------------------------------------------------
// 4. Customer Support Inquiries (طلبات الدعم الفني للعملاء)
// ---------------------------------------------------------------------------
export async function loadSupportInquiriesFromDb(): Promise<CustomerSupportInquiry[]> {
  const fromIdb = await idbReadStoreAll<CustomerSupportInquiry>(SUPPORT_INQUIRIES_STORE_NAME);
  if (fromIdb.length > 0) {
    const sorted = [...fromIdb].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    writeJsonStorage(LS_SUPPORT_INQUIRIES_KEY, sorted);
    return sorted;
  }
  const fromLs = readJsonStorage<CustomerSupportInquiry[]>(LS_SUPPORT_INQUIRIES_KEY, []);
  if (Array.isArray(fromLs) && fromLs.length > 0) {
    await idbReplaceStoreAll(SUPPORT_INQUIRIES_STORE_NAME, fromLs);
  }
  return Array.isArray(fromLs) ? fromLs : [];
}

export async function saveSupportInquiriesToDb(
  items: CustomerSupportInquiry[]
): Promise<void> {
  writeJsonStorage(LS_SUPPORT_INQUIRIES_KEY, items);
  await idbReplaceStoreAll(SUPPORT_INQUIRIES_STORE_NAME, items);
}

// ---------------------------------------------------------------------------
// 5. Creation Editor Presets & Custom Lists (قوائم المحرر: الحالات، القنوات، المدد، الباقات، الوسائط)
// ---------------------------------------------------------------------------
export async function loadCreationEditorPresetsFromDb(): Promise<
  Record<'activity' | 'trip', CreationEditorPresetsRecord>
> {
  const emptyRecord = (id: 'activity' | 'trip'): CreationEditorPresetsRecord => ({
    id,
    statuses: [],
    customChannels: [],
    durations: [],
    pricingPackages: [],
    mediaLibrary: [],
    updatedAt: ''
  });

  const rows = await idbReadStoreAll<CreationEditorPresetsRecord>(
    CREATION_EDITOR_PRESETS_STORE_NAME
  );
  if (rows.length > 0) {
    const map: Record<'activity' | 'trip', CreationEditorPresetsRecord> = {
      activity: rows.find((r) => r.id === 'activity') || emptyRecord('activity'),
      trip: rows.find((r) => r.id === 'trip') || emptyRecord('trip')
    };
    writeJsonStorage(LS_CREATION_PRESETS_KEY, map);
    return map;
  }

  const fromLs = readJsonStorage<Partial<Record<'activity' | 'trip', CreationEditorPresetsRecord>>>(
    LS_CREATION_PRESETS_KEY,
    {}
  );
  return {
    activity: fromLs.activity || emptyRecord('activity'),
    trip: fromLs.trip || emptyRecord('trip')
  };
}

export async function saveCreationEditorPresetsToDb(
  map: Record<'activity' | 'trip', CreationEditorPresetsRecord>
): Promise<void> {
  writeJsonStorage(LS_CREATION_PRESETS_KEY, map);
  await idbReplaceStoreAll(CREATION_EDITOR_PRESETS_STORE_NAME, [map.activity, map.trip]);
}
