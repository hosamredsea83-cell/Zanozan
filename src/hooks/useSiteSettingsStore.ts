import { useCallback, useEffect, useRef, useState } from 'react';
import type { AppUser } from '../types/auth';
import {
  getDefaultSubscriberSiteSettings,
  SubscriberSiteSettings
} from '../types/theme';
import { formatAuditTimestamp } from '../types/audit';
import type { LogAuditEventInput } from './useAuditLogStore';
import { fetchDomainStore, saveDomainStore } from '../services/serverStoreSync';

const OWNER_SITE_SETTINGS_STORAGE_KEY = 'zanoza_owner_site_settings_v1';

function readStoredSiteSettings(): Record<string, SubscriberSiteSettings> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(OWNER_SITE_SETTINGS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, SubscriberSiteSettings>)
      : {};
  } catch {
    return {};
  }
}

export function useSiteSettingsStore(
  currentUser: AppUser,
  onAuditLog: (input: LogAuditEventInput) => void
) {
  const [siteSettingsByOwner, setSiteSettingsByOwner] = useState<
    Record<string, SubscriberSiteSettings>
  >(() => readStoredSiteSettings());
  const hasHydratedRef = useRef(false);

  useEffect(() => {
    let active = true;
    fetchDomainStore<Record<string, SubscriberSiteSettings>>('owner_site_settings')
      .then((srvData) => {
        if (!active) return;
        if (srvData && typeof srvData === 'object' && Object.keys(srvData).length > 0) {
          setSiteSettingsByOwner((prev) => ({ ...srvData, ...prev }));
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
      window.localStorage.setItem(
        OWNER_SITE_SETTINGS_STORAGE_KEY,
        JSON.stringify(siteSettingsByOwner)
      );
    } catch {
      // ignore storage errors
    }
    if (hasHydratedRef.current) {
      void saveDomainStore('owner_site_settings', siteSettingsByOwner);
    }
  }, [siteSettingsByOwner]);

  const getSiteSettingsForOwner = useCallback(
    (owner?: Partial<AppUser> | null, ownerIdOverride?: string): SubscriberSiteSettings => {
      const targetId = (ownerIdOverride || owner?.id || currentUser.id).trim() || currentUser.id;
      const defaults = getDefaultSubscriberSiteSettings(owner || { id: targetId });
      const stored = siteSettingsByOwner[targetId];
      if (!stored) return defaults;
      return {
        ...defaults,
        ...stored,
        aiAssistant: {
          mode: stored.aiAssistant?.mode || defaults.aiAssistant?.mode || 'advisory_and_booking',
          assistantName:
            stored.aiAssistant?.assistantName !== undefined
              ? stored.aiAssistant.assistantName
              : defaults.aiAssistant?.assistantName,
          welcomeMessage:
            stored.aiAssistant?.welcomeMessage !== undefined
              ? stored.aiAssistant.welcomeMessage
              : defaults.aiAssistant?.welcomeMessage,
          customInstructions:
            stored.aiAssistant?.customInstructions !== undefined
              ? stored.aiAssistant.customInstructions
              : defaults.aiAssistant?.customInstructions
        },
        collectionPreferences: Array.isArray(stored.collectionPreferences)
          ? stored.collectionPreferences
          : defaults.collectionPreferences || [],
        ownerId: targetId
      };
    },
    [siteSettingsByOwner, currentUser.id]
  );

  const currentSiteSettings: SubscriberSiteSettings = getSiteSettingsForOwner(currentUser);

  const updateCurrentUserSiteSettings = useCallback(
    (patch: Partial<SubscriberSiteSettings>) => {
      const ts = formatAuditTimestamp();
      const base = getSiteSettingsForOwner(currentUser);
      const next: SubscriberSiteSettings = {
        ...base,
        ...patch,
        ownerId: currentUser.id,
        updatedAt: ts.formattedDateTime,
        updatedByName: currentUser.name
      };
      setSiteSettingsByOwner((prev) => ({
        ...prev,
        [currentUser.id]: next
      }));
      onAuditLog({
        actor: currentUser,
        action: 'update',
        domain: 'theme',
        entityId: `site-settings-${currentUser.id}`,
        entityName: next.siteName || currentUser.companyName,
        summary: `حدّث ${currentUser.name} البيانات الأساسية لموقعه (${next.siteName}) · الدومين: ${next.domain}`
      });
    },
    [currentUser, getSiteSettingsForOwner, onAuditLog]
  );

  const resetCurrentUserSiteSettings = useCallback(() => {
    const ts = formatAuditTimestamp();
    const defaults: SubscriberSiteSettings = {
      ...getDefaultSubscriberSiteSettings(currentUser),
      updatedAt: ts.formattedDateTime,
      updatedByName: currentUser.name
    };
    setSiteSettingsByOwner((prev) => ({
      ...prev,
      [currentUser.id]: defaults
    }));
    onAuditLog({
      actor: currentUser,
      action: 'update',
      domain: 'theme',
      entityId: `site-settings-${currentUser.id}`,
      entityName: defaults.siteName,
      summary: `استعاد ${currentUser.name} البيانات الأساسية الافتراضية لموقعه`
    });
  }, [currentUser, onAuditLog]);

  return {
    currentSiteSettings,
    siteSettingsByOwner,
    getSiteSettingsForOwner,
    updateCurrentUserSiteSettings,
    resetCurrentUserSiteSettings
  };
}
