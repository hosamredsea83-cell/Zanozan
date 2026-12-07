import { useCallback, useEffect, useRef, useState } from 'react';
import type { AppUser } from '../types/auth';
import {
  BLUE_BLACK_CLASSIC_SAVED_TEMPLATE,
  CustomThemeTemplate,
  getDefaultOwnerTheme,
  OwnerThemeSettings
} from '../types/theme';
import { formatAuditTimestamp } from '../types/audit';
import type { LogAuditEventInput } from './useAuditLogStore';
import { fetchDomainStore, saveDomainStore } from '../services/serverStoreSync';

const OWNER_THEMES_STORAGE_KEY = 'zanoza_owner_themes_v1';
const CUSTOM_TEMPLATES_STORAGE_KEY = 'zanoza_owner_custom_templates_v1';
const EYE_COMFORT_MIGRATED_KEY = 'zanoza_eye_comfort_migrated_v1';
const BLUE_BLACK_SEEDED_KEY = 'zanoza_blue_black_tpl_seeded_v1';

const OLD_DARK_DEFAULT_TEMPLATES = new Set(['classic_dark', 'coastal_compact', 'resort_modern']);

function ensureBlueBlackTemplatePresent(templates: CustomThemeTemplate[], forceSeed: boolean): CustomThemeTemplate[] {
  const alreadyPresent = templates.some(
    (t) => t.id === BLUE_BLACK_CLASSIC_SAVED_TEMPLATE.id || t.name.trim() === BLUE_BLACK_CLASSIC_SAVED_TEMPLATE.name
  );
  if (alreadyPresent || !forceSeed) return templates;
  return [...templates, { ...BLUE_BLACK_CLASSIC_SAVED_TEMPLATE }];
}

function migrateLegacyThemesMap(map: Record<string, OwnerThemeSettings>): Record<string, OwnerThemeSettings> {
  const next: Record<string, OwnerThemeSettings> = {};
  for (const [uid, cfg] of Object.entries(map)) {
    if (!cfg || typeof cfg !== 'object') continue;
    if (OLD_DARK_DEFAULT_TEMPLATES.has(cfg.templateId)) {
      const comfortDefault = getDefaultOwnerTheme(uid);
      next[uid] = {
        ...cfg,
        templateId: comfortDefault.templateId,
        colorPreset: comfortDefault.colorPreset
      };
    } else {
      next[uid] = cfg;
    }
  }
  return next;
}

function readStoredOwnerThemes(shouldMigrateLegacyDark: boolean): Record<string, OwnerThemeSettings> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(OWNER_THEMES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    const record = parsed && typeof parsed === 'object' ? (parsed as Record<string, OwnerThemeSettings>) : {};
    return shouldMigrateLegacyDark ? migrateLegacyThemesMap(record) : record;
  } catch {
    return {};
  }
}

function readStoredCustomTemplates(shouldSeedBlueBlack: boolean): CustomThemeTemplate[] {
  if (typeof window === 'undefined') return ensureBlueBlackTemplatePresent([], shouldSeedBlueBlack);
  try {
    const raw = window.localStorage.getItem(CUSTOM_TEMPLATES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(parsed) ? (parsed as CustomThemeTemplate[]) : [];
    return ensureBlueBlackTemplatePresent(list, shouldSeedBlueBlack);
  } catch {
    return ensureBlueBlackTemplatePresent([], shouldSeedBlueBlack);
  }
}

export function useOwnerThemeStore(
  currentUser: AppUser,
  onAuditLog: (input: LogAuditEventInput) => void
) {
  const didRunEyeComfortMigrationThisBootRef = useRef<boolean>(false);
  const shouldSeedBlueBlackOnBootRef = useRef<boolean>(false);

  const [themesByUser, setThemesByUser] = useState<Record<string, OwnerThemeSettings>>(() => {
    let shouldMigrate = false;
    if (typeof window !== 'undefined') {
      try {
        if (!window.localStorage.getItem(EYE_COMFORT_MIGRATED_KEY)) {
          shouldMigrate = true;
          didRunEyeComfortMigrationThisBootRef.current = true;
          window.localStorage.setItem(EYE_COMFORT_MIGRATED_KEY, '1');
        }
      } catch {
        // ignore
      }
    }
    return readStoredOwnerThemes(shouldMigrate);
  });

  const [customTemplates, setCustomTemplates] = useState<CustomThemeTemplate[]>(() => {
    let shouldSeed = true;
    if (typeof window !== 'undefined') {
      try {
        shouldSeed = !window.localStorage.getItem(BLUE_BLACK_SEEDED_KEY);
        shouldSeedBlueBlackOnBootRef.current = shouldSeed;
        if (shouldSeed) {
          window.localStorage.setItem(BLUE_BLACK_SEEDED_KEY, '1');
        }
      } catch {
        shouldSeed = true;
      }
    }
    return readStoredCustomTemplates(shouldSeed);
  });

  const hasHydratedRef = useRef(false);
  const hasHydratedCustomTemplatesRef = useRef(false);

  useEffect(() => {
    let active = true;
    fetchDomainStore<Record<string, OwnerThemeSettings>>('owner_themes')
      .then((srvThemes) => {
        if (!active) return;
        if (srvThemes && typeof srvThemes === 'object' && Object.keys(srvThemes).length > 0) {
          const normalizedSrv = didRunEyeComfortMigrationThisBootRef.current
            ? migrateLegacyThemesMap(srvThemes)
            : srvThemes;
          setThemesByUser((prev) => ({ ...normalizedSrv, ...prev }));
        }
        hasHydratedRef.current = true;
      })
      .catch(() => {
        hasHydratedRef.current = true;
      });

    fetchDomainStore<CustomThemeTemplate[]>('owner_custom_templates')
      .then((srvTemplates) => {
        if (!active) return;
        if (Array.isArray(srvTemplates) && srvTemplates.length > 0) {
          setCustomTemplates((prev) => {
            const byId = new Map<string, CustomThemeTemplate>();
            srvTemplates.forEach((tpl) => {
              if (tpl && tpl.id) byId.set(tpl.id, tpl);
            });
            prev.forEach((tpl) => {
              if (tpl && tpl.id) byId.set(tpl.id, tpl);
            });
            return ensureBlueBlackTemplatePresent(
              Array.from(byId.values()),
              shouldSeedBlueBlackOnBootRef.current
            );
          });
        }
        hasHydratedCustomTemplatesRef.current = true;
      })
      .catch(() => {
        hasHydratedCustomTemplatesRef.current = true;
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(OWNER_THEMES_STORAGE_KEY, JSON.stringify(themesByUser));
    } catch {
      // ignore storage errors
    }
    if (hasHydratedRef.current) {
      void saveDomainStore('owner_themes', themesByUser);
    }
  }, [themesByUser]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CUSTOM_TEMPLATES_STORAGE_KEY, JSON.stringify(customTemplates));
    } catch {
      // ignore storage errors
    }
    if (hasHydratedCustomTemplatesRef.current) {
      void saveDomainStore('owner_custom_templates', customTemplates);
    }
  }, [customTemplates]);

  const getThemeForOwner = useCallback(
    (ownerId?: string): OwnerThemeSettings => {
      const targetId = (ownerId || currentUser.id).trim() || currentUser.id;
      return themesByUser[targetId] || getDefaultOwnerTheme(targetId);
    },
    [themesByUser, currentUser.id]
  );

  const getCustomTemplatesForOwner = useCallback(
    (ownerId?: string): CustomThemeTemplate[] => {
      const targetId = (ownerId || currentUser.id).trim() || currentUser.id;
      return customTemplates.filter((t) => t.ownerId === targetId || t.ownerId === 'shared');
    },
    [customTemplates, currentUser.id]
  );

  const currentTheme: OwnerThemeSettings = getThemeForOwner(currentUser.id);

  const updateCurrentUserTheme = (patch: Partial<OwnerThemeSettings>) => {
    const ts = formatAuditTimestamp();
    const next: OwnerThemeSettings = {
      ...currentTheme,
      ...patch,
      userId: currentUser.id,
      updatedAt: ts.formattedDateTime,
      updatedByName: currentUser.name
    };
    setThemesByUser((prev) => ({
      ...prev,
      [currentUser.id]: next
    }));
    onAuditLog({
      actor: currentUser,
      action: 'update',
      domain: 'theme',
      entityId: `theme-${currentUser.id}`,
      entityName: `تصميم ${currentUser.name}`,
      summary: `حدّث ${currentUser.name} قالب وألوان وخطوط موقع المشترك لعملائه`,
      details: `القالب: ${next.templateId} · اللون: ${
        next.colorPreset === 'custom' ? next.customPrimaryHex || 'custom' : next.colorPreset
      } · الخط: ${next.fontFamily}`
    });
  };

  const resetCurrentUserTheme = () => {
    const ts = formatAuditTimestamp();
    const fallback = {
      ...getDefaultOwnerTheme(currentUser.id),
      updatedAt: ts.formattedDateTime,
      updatedByName: currentUser.name
    };
    setThemesByUser((prev) => ({
      ...prev,
      [currentUser.id]: fallback
    }));
    onAuditLog({
      actor: currentUser,
      action: 'update',
      domain: 'theme',
      entityId: `theme-${currentUser.id}`,
      entityName: `تصميم ${currentUser.name}`,
      summary: `استعاد ${currentUser.name} التصميم الافتراضي لموقعه`
    });
  };

  const saveCustomTemplate = (
    draft: Omit<CustomThemeTemplate, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
    applyImmediately = false
  ): CustomThemeTemplate => {
    const ts = formatAuditTimestamp();
    const existing = draft.id ? customTemplates.find((t) => t.id === draft.id) : undefined;
    const savedRecord: CustomThemeTemplate = {
      ...draft,
      id: existing ? existing.id : `custom-tpl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      ownerId: draft.ownerId || currentUser.id,
      createdAt: existing?.createdAt || ts.formattedDateTime,
      updatedAt: ts.formattedDateTime,
      createdByName: existing?.createdByName || currentUser.name
    };

    setCustomTemplates((prev) => {
      const idx = prev.findIndex((t) => t.id === savedRecord.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = savedRecord;
        return next;
      }
      return [savedRecord, ...prev];
    });

    onAuditLog({
      actor: currentUser,
      action: existing ? 'update' : 'create',
      domain: 'theme',
      entityId: savedRecord.id,
      entityName: savedRecord.name,
      summary: `${existing ? 'عدّل' : 'صمّم'} ${currentUser.name} قالباً خاصاً «${savedRecord.name}» (${
        savedRecord.isLight ? 'فاتح' : 'داكن'
      })`
    });

    if (applyImmediately) {
      updateCurrentUserTheme({
        templateId: savedRecord.id,
        colorPreset: 'custom',
        customPrimaryHex: savedRecord.primaryHex,
        customSecondaryHex: savedRecord.primaryHex,
        fontFamily: savedRecord.fontFamily,
        fontScale: savedRecord.fontScale,
        radiusMode: savedRecord.radiusMode
      });
    }

    return savedRecord;
  };

  const deleteCustomTemplate = (templateId: string) => {
    const target = customTemplates.find((t) => t.id === templateId);
    setCustomTemplates((prev) => prev.filter((t) => t.id !== templateId));
    if (currentTheme.templateId === templateId) {
      const defaultTheme = getDefaultOwnerTheme(currentUser.id);
      updateCurrentUserTheme({
        templateId: defaultTheme.templateId,
        colorPreset: defaultTheme.colorPreset
      });
    }
    if (target) {
      onAuditLog({
        actor: currentUser,
        action: 'delete',
        domain: 'theme',
        entityId: templateId,
        entityName: target.name,
        summary: `حذف ${currentUser.name} القالب المصمم «${target.name}»`
      });
    }
  };

  return {
    currentTheme,
    themesByUser,
    customTemplates,
    getThemeForOwner,
    getCustomTemplatesForOwner,
    updateCurrentUserTheme,
    resetCurrentUserTheme,
    saveCustomTemplate,
    deleteCustomTemplate
  };
}
