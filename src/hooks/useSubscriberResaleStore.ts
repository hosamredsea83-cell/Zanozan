import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  Activity,
  ActivityMediaItem,
  CancellationPolicy,
  CentralCategoryType,
  PriceTier,
  Waypoint
} from '../types/activity';
import type { AppUser } from '../types/auth';
import type { TripRecord } from '../types/trip';
import { formatAuditTimestamp } from '../types/audit';
import type { LogAuditEventInput } from './useAuditLogStore';
import { fetchDomainStore, saveDomainStore } from '../services/serverStoreSync';

export type ResaleChannels = Activity['channels'];

export const DEFAULT_RESALE_CHANNELS: ResaleChannels = {
  ownerStorefront: true,
  tourismMarketplace: false,
  mobileApp: false,
  b2bAgencies: false,
  b2cCustomers: false
};

export interface SubscriberResaleActivityOverrides {
  name?: string;
  summary?: string;
  description?: string;
  tripNature?: string;
  primaryCategory?: CentralCategoryType;
  categoryPath?: string[];
  highlights?: string[];
  importantInfo?: string[];
  whatToBring?: string[];
  notAllowed?: string[];
  knowBeforeYouGo?: string[];
  notSuitableFor?: string[];
  duration?: {
    days: number;
    hours: number;
    minutes: number;
  };
  location?: {
    primarySite: string;
    country: string;
    city: string;
    itinerary: Waypoint[];
  };
  media?: ActivityMediaItem[];
  inclusions?: {
    meals: string[];
    drinks: string[];
    equipmentProvided: string[];
    guideLanguage: string[];
    notIncluded: string[];
  };
  safetyRules?: {
    minAge: number;
    clientPrerequisites: string[];
    attireGearNotes: string;
    safetyInstructions: string;
    hasGuideSupervisor: boolean;
    insuranceCoverage: string;
    additionalNotes?: string;
  };
  cancellationPolicy?: CancellationPolicy;
  logistics?: {
    requiresTransfer: boolean;
    transferProvidedByOwner: boolean;
    pickupPoint: string;
    dropoffPoint: string;
    passengerCapacity: number;
  };
  channels?: ResaleChannels;
}

export interface SubscriberActivityProfitEntry {
  id: string; // `${subscriberId}::${activityId}`
  subscriberId: string;
  subscriberName: string;
  subscriberCompanyName: string;
  activityId: string;
  activityKind: 'activity' | 'trip';
  activityName?: string;
  enabled: boolean;
  profitType: 'fixed' | 'percentage';
  profitValueEGP: number; // Fixed amount EGP or %
  profitValueEUR: number; // Fixed amount EUR or %
  customOverrides?: SubscriberResaleActivityOverrides;
  updatedAt: string;
}

export interface UpsertSubscriberResaleInput {
  activityId: string;
  activityKind: 'activity' | 'trip';
  activityName?: string;
  enabled: boolean;
  profitType: 'fixed' | 'percentage';
  profitValueEGP: number;
  profitValueEUR: number;
  customOverrides?: SubscriberResaleActivityOverrides;
}

const STORAGE_KEY = 'zanoza_subscriber_resale_markups_v1';

function readStoredMarkups(): Record<string, SubscriberActivityProfitEntry> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, SubscriberActivityProfitEntry>)
      : {};
  } catch {
    return {};
  }
}

export function makeResaleEntryId(subscriberId: string, activityId: string): string {
  return `${subscriberId}::${activityId}`;
}

export function resolveResaleEntryChannels(
  entry?: Pick<SubscriberActivityProfitEntry, 'customOverrides'> | null
): ResaleChannels {
  const ch = entry?.customOverrides?.channels;
  if (!ch) return { ...DEFAULT_RESALE_CHANNELS };
  return {
    ownerStorefront: Boolean(ch.ownerStorefront),
    tourismMarketplace: Boolean(ch.tourismMarketplace),
    mobileApp: Boolean(ch.mobileApp),
    b2bAgencies: Boolean(ch.b2bAgencies),
    b2cCustomers: Boolean(ch.b2cCustomers)
  };
}

export function isResaleEntryVisibleOnChannel(
  entry: SubscriberActivityProfitEntry | undefined | null,
  channel: 'company_storefront' | 'platform_storefront' | 'b2b_marketplace'
): boolean {
  if (!entry || !entry.enabled) return false;
  const ch = resolveResaleEntryChannels(entry);
  if (channel === 'company_storefront') {
    return Boolean(ch.ownerStorefront || ch.b2cCustomers);
  }
  if (channel === 'platform_storefront') {
    return Boolean(ch.tourismMarketplace || ch.b2cCustomers || ch.mobileApp);
  }
  return Boolean(ch.b2bAgencies || ch.tourismMarketplace);
}

export function resolveSubscriberBaseCost(item: Activity | TripRecord): {
  adultEGP: number;
  childEGP: number;
  infantEGP: number;
  privateTotalEGP: number;
  adultEUR: number;
  childEUR: number;
  infantEUR: number;
  privateTotalEUR: number;
  usesB2BRateEGP: boolean;
  usesB2BRateEUR: boolean;
} {
  const egB2C = item.pricing.egyptianB2C;
  const egB2B = item.pricing.egyptianB2B;
  const frB2C = item.pricing.foreignerB2C;
  const frB2B = item.pricing.foreignerB2B;

  const usesB2BRateEGP = Boolean(
    (egB2B?.adultEGP || 0) > 0 || (egB2B?.privateTotalEGP || 0) > 0
  );
  const usesB2BRateEUR = Boolean(
    (frB2B?.adultEUR || 0) > 0 || (frB2B?.privateTotalEUR || 0) > 0
  );

  return {
    adultEGP: (egB2B?.adultEGP || 0) > 0 ? Number(egB2B!.adultEGP) : Number(egB2C?.adultEGP || 0),
    childEGP: (egB2B?.childEGP || 0) > 0 ? Number(egB2B!.childEGP) : Number(egB2C?.childEGP || 0),
    infantEGP: (egB2B?.infantEGP || 0) > 0 ? Number(egB2B!.infantEGP) : Number(egB2C?.infantEGP || 0),
    privateTotalEGP:
      (egB2B?.privateTotalEGP || 0) > 0
        ? Number(egB2B!.privateTotalEGP)
        : Number(egB2C?.privateTotalEGP || 0),
    adultEUR: (frB2B?.adultEUR || 0) > 0 ? Number(frB2B!.adultEUR) : Number(frB2C?.adultEUR || 0),
    childEUR: (frB2B?.childEUR || 0) > 0 ? Number(frB2B!.childEUR) : Number(frB2C?.childEUR || 0),
    infantEUR: (frB2B?.infantEUR || 0) > 0 ? Number(frB2B!.infantEUR) : Number(frB2C?.infantEUR || 0),
    privateTotalEUR:
      (frB2B?.privateTotalEUR || 0) > 0
        ? Number(frB2B!.privateTotalEUR)
        : Number(frB2C?.privateTotalEUR || 0),
    usesB2BRateEGP,
    usesB2BRateEUR
  };
}

function addMarkupAmount(
  baseValue: number,
  profitType: 'fixed' | 'percentage',
  profitValue: number,
  allowZeroBase = false
): number {
  const base = Math.max(0, Number(baseValue) || 0);
  const val = Math.max(0, Number(profitValue) || 0);
  if (base <= 0 && !allowZeroBase) return 0;
  if (profitType === 'percentage') {
    return Number((base * (1 + val / 100)).toFixed(2));
  }
  return Number((base + val).toFixed(2));
}

export function computeSubscriberResalePreview(
  item: Activity | TripRecord,
  profitType: 'fixed' | 'percentage',
  profitValueEGP: number,
  profitValueEUR: number
): {
  baseCostEGP: number;
  baseCostEUR: number;
  usesB2BRateEGP: boolean;
  usesB2BRateEUR: boolean;
  profitAmountEGP: number;
  profitAmountEUR: number;
  finalSellEGP: number;
  finalSellEUR: number;
} {
  const cost = resolveSubscriberBaseCost(item);
  const baseCostEGP = cost.adultEGP > 0 ? cost.adultEGP : cost.privateTotalEGP;
  const baseCostEUR = cost.adultEUR > 0 ? cost.adultEUR : cost.privateTotalEUR;

  const finalSellEGP = addMarkupAmount(baseCostEGP, profitType, profitValueEGP);
  const finalSellEUR = addMarkupAmount(baseCostEUR, profitType, profitValueEUR);

  return {
    baseCostEGP,
    baseCostEUR,
    usesB2BRateEGP: cost.usesB2BRateEGP,
    usesB2BRateEUR: cost.usesB2BRateEUR,
    profitAmountEGP: Number(Math.max(0, finalSellEGP - baseCostEGP).toFixed(2)),
    profitAmountEUR: Number(Math.max(0, finalSellEUR - baseCostEUR).toFixed(2)),
    finalSellEGP,
    finalSellEUR
  };
}

export function applySubscriberProfitToExperience<T extends Activity | TripRecord>(
  item: T,
  entry: SubscriberActivityProfitEntry,
  options?: {
    overrideCatalogId?: string;
    assignSubscriberAsOwner?: boolean;
  }
): T & {
  _sourceActivityId?: string;
  _resaleSubscriberId?: string;
  _resellerProfitApplied?: boolean;
  _originalOwnerCompany?: string;
} {
  const cost = resolveSubscriberBaseCost(item);
  const nextEg: PriceTier = {
    ...item.pricing.egyptianB2C,
    adultEGP: addMarkupAmount(cost.adultEGP, entry.profitType, entry.profitValueEGP),
    childEGP:
      cost.childEGP > 0
        ? addMarkupAmount(
            cost.childEGP,
            entry.profitType,
            entry.profitType === 'percentage'
              ? entry.profitValueEGP
              : Number((entry.profitValueEGP * 0.6).toFixed(2))
          )
        : 0,
    infantEGP: cost.infantEGP,
    privateTotalEGP:
      cost.privateTotalEGP > 0
        ? addMarkupAmount(cost.privateTotalEGP, entry.profitType, entry.profitValueEGP)
        : item.pricing.egyptianB2C.privateTotalEGP
  };

  const nextFr: PriceTier = {
    ...item.pricing.foreignerB2C,
    adultEUR: addMarkupAmount(cost.adultEUR, entry.profitType, entry.profitValueEUR),
    childEUR:
      cost.childEUR > 0
        ? addMarkupAmount(
            cost.childEUR,
            entry.profitType,
            entry.profitType === 'percentage'
              ? entry.profitValueEUR
              : Number((entry.profitValueEUR * 0.6).toFixed(2))
          )
        : 0,
    infantEUR: cost.infantEUR,
    privateTotalEUR:
      cost.privateTotalEUR > 0
        ? addMarkupAmount(cost.privateTotalEUR, entry.profitType, entry.profitValueEUR)
        : item.pricing.foreignerB2C.privateTotalEUR
  };

  const ov = entry.customOverrides;
  const resolvedChannels = resolveResaleEntryChannels(entry);

  return {
    ...item,
    id: options?.overrideCatalogId || item.id,
    name: ov?.name?.trim() ? ov.name.trim() : item.name,
    summary: ov?.summary !== undefined ? ov.summary : item.summary,
    description: ov?.description?.trim() ? ov.description.trim() : item.description,
    tripNature: ov?.tripNature !== undefined ? ov.tripNature : item.tripNature,
    primaryCategory: ov?.primaryCategory || item.primaryCategory,
    categoryPath:
      ov?.categoryPath && ov.categoryPath.length > 0 ? ov.categoryPath : item.categoryPath,
    highlights: ov?.highlights !== undefined ? ov.highlights : item.highlights,
    importantInfo: ov?.importantInfo !== undefined ? ov.importantInfo : item.importantInfo,
    whatToBring: ov?.whatToBring !== undefined ? ov.whatToBring : item.whatToBring,
    notAllowed: ov?.notAllowed !== undefined ? ov.notAllowed : item.notAllowed,
    knowBeforeYouGo: ov?.knowBeforeYouGo !== undefined ? ov.knowBeforeYouGo : item.knowBeforeYouGo,
    notSuitableFor: ov?.notSuitableFor !== undefined ? ov.notSuitableFor : item.notSuitableFor,
    duration: ov?.duration ? { ...item.duration, ...ov.duration } : item.duration,
    location: ov?.location
      ? {
          ...item.location,
          primarySite: ov.location.primarySite ?? item.location.primarySite,
          country: ov.location.country ?? item.location.country,
          city: ov.location.city ?? item.location.city,
          itinerary:
            ov.location.itinerary !== undefined ? ov.location.itinerary : item.location.itinerary
        }
      : item.location,
    media: ov?.media && ov.media.length > 0 ? ov.media : item.media,
    inclusions: ov?.inclusions
      ? {
          ...item.inclusions,
          meals: ov.inclusions.meals ?? item.inclusions.meals,
          drinks: ov.inclusions.drinks ?? item.inclusions.drinks,
          equipmentProvided:
            ov.inclusions.equipmentProvided ?? item.inclusions.equipmentProvided,
          guideLanguage: ov.inclusions.guideLanguage ?? item.inclusions.guideLanguage,
          notIncluded: ov.inclusions.notIncluded ?? item.inclusions.notIncluded
        }
      : item.inclusions,
    safetyRules: ov?.safetyRules
      ? {
          ...item.safetyRules,
          ...ov.safetyRules
        }
      : item.safetyRules,
    cancellationPolicy: ov?.cancellationPolicy
      ? {
          ...item.cancellationPolicy,
          ...ov.cancellationPolicy
        }
      : item.cancellationPolicy,
    logistics: ov?.logistics
      ? {
          ...item.logistics,
          ...ov.logistics
        }
      : item.logistics,
    channels: resolvedChannels,
    owner: options?.assignSubscriberAsOwner
      ? {
          ...item.owner,
          id: entry.subscriberId,
          name: entry.subscriberName,
          companyName: entry.subscriberCompanyName || entry.subscriberName
        }
      : item.owner,
    // Original B2B pricing remains locked/untouched; B2C pricing reflects original base + subscriber profit
    pricing: {
      ...item.pricing,
      egyptianB2C: nextEg,
      foreignerB2C: nextFr
    },
    _sourceActivityId: item.id,
    _resaleSubscriberId: entry.subscriberId,
    _resellerProfitApplied: true,
    _originalOwnerCompany: item.owner?.companyName || item.owner?.name
  } as T & {
    _sourceActivityId?: string;
    _resaleSubscriberId?: string;
    _resellerProfitApplied?: boolean;
    _originalOwnerCompany?: string;
  };
}

export function useSubscriberResaleStore(
  currentUser: AppUser,
  onAuditLog: (input: LogAuditEventInput) => void
) {
  const [markupsByKey, setMarkupsByKey] = useState<Record<string, SubscriberActivityProfitEntry>>(
    () => readStoredMarkups()
  );
  const hasHydratedRef = useRef(false);

  useEffect(() => {
    let active = true;
    fetchDomainStore<Record<string, SubscriberActivityProfitEntry>>('subscriber_resale_markups')
      .then((srv) => {
        if (!active) return;
        if (srv && typeof srv === 'object' && Object.keys(srv).length > 0) {
          setMarkupsByKey((prev) => ({ ...srv, ...prev }));
        }
        hasHydratedRef.current = true;
      })
      .catch(() => {
        hasHydratedRef.current = true;
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(markupsByKey));
    } catch {
      // ignore storage quota errors
    }
    if (hasHydratedRef.current) {
      void saveDomainStore('subscriber_resale_markups', markupsByKey);
    }
  }, [markupsByKey]);

  const getMarkupsForSubscriber = useCallback(
    (subscriberId?: string): Record<string, SubscriberActivityProfitEntry> => {
      const targetId = (subscriberId || currentUser.id).trim() || currentUser.id;
      const out: Record<string, SubscriberActivityProfitEntry> = {};
      Object.values(markupsByKey).forEach((entry) => {
        if (entry && entry.subscriberId === targetId && entry.enabled) {
          out[entry.activityId] = entry;
        }
      });
      return out;
    },
    [markupsByKey, currentUser.id]
  );

  const upsertResaleMarkup = useCallback(
    (input: UpsertSubscriberResaleInput): SubscriberActivityProfitEntry => {
      const ts = formatAuditTimestamp();
      const id = makeResaleEntryId(currentUser.id, input.activityId);
      const record: SubscriberActivityProfitEntry = {
        id,
        subscriberId: currentUser.id,
        subscriberName: currentUser.name,
        subscriberCompanyName: currentUser.companyName || currentUser.name,
        activityId: input.activityId,
        activityKind: input.activityKind,
        activityName: input.customOverrides?.name?.trim() || input.activityName,
        enabled: input.enabled,
        profitType: input.profitType,
        profitValueEGP: Math.max(0, Number(input.profitValueEGP) || 0),
        profitValueEUR: Math.max(0, Number(input.profitValueEUR) || 0),
        customOverrides: input.customOverrides,
        updatedAt: ts.formattedDateTime
      };
      setMarkupsByKey((prev) => ({
        ...prev,
        [id]: record
      }));
      onAuditLog({
        actor: currentUser,
        action: 'update',
        domain: 'activity',
        entityId: input.activityId,
        entityName: record.activityName || input.activityId,
        summary: input.enabled
          ? `حدّد ${currentUser.name} النشاط «${record.activityName || input.activityId}» مع هامش ربح وتخصيص بياناته وقنوات عرضه (${
              input.profitType === 'percentage'
                ? `${record.profitValueEGP}% مصري / ${record.profitValueEUR}% أجنبي`
                : `${record.profitValueEGP} ج.م / €${record.profitValueEUR}`
            })`
          : `أوقف ${currentUser.name} عرض النشاط «${record.activityName || input.activityId}» من قائمة أرباحه`
      });
      return record;
    },
    [currentUser, onAuditLog]
  );

  const removeResaleMarkup = useCallback(
    (activityId: string, activityName?: string) => {
      const id = makeResaleEntryId(currentUser.id, activityId);
      setMarkupsByKey((prev) => {
        if (!prev[id]) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      });
      onAuditLog({
        actor: currentUser,
        action: 'delete',
        domain: 'activity',
        entityId: activityId,
        entityName: activityName || activityId,
        summary: `أزال ${currentUser.name} النشاط «${activityName || activityId}» من قائمة الأنشطة المضاف عليها ربح خاص`
      });
    },
    [currentUser, onAuditLog]
  );

  return {
    markupsByKey,
    getMarkupsForSubscriber,
    upsertResaleMarkup,
    removeResaleMarkup
  };
}
