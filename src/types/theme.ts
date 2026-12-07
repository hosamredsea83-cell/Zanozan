import type { AppUser } from './auth';

export type BuiltInThemeTemplateId =
  | 'calm_daylight'
  | 'classic_dark'
  | 'coastal_compact'
  | 'resort_modern'
  | 'luxury_light'
  | 'my_eand';

export type ThemeTemplateId = BuiltInThemeTemplateId | (string & {});

export type ThemeColorPresetId =
  | 'calm_ocean'
  | 'cyan'
  | 'emerald'
  | 'amber'
  | 'violet'
  | 'rose'
  | 'e_and_red'
  | 'custom';

export type ThemeFontId =
  | 'Tajawal'
  | 'Cairo'
  | 'IBM Plex Sans Arabic'
  | 'Almarai'
  | 'Readex Pro';

export type ThemeFontScale = 'compact' | 'standard' | 'comfortable';
export type ThemeRadiusMode = 'sharp' | 'balanced' | 'rounded';

export interface OwnerThemeSettings {
  userId: string;
  templateId: ThemeTemplateId;
  colorPreset: ThemeColorPresetId;
  customPrimaryHex?: string;
  customSecondaryHex?: string;
  fontFamily: ThemeFontId;
  fontScale: ThemeFontScale;
  radiusMode: ThemeRadiusMode;
  updatedAt?: string;
  updatedByName?: string;
}

export interface CustomThemeTemplate {
  id: string;
  ownerId: string;
  name: string;
  subtitle: string;
  isLight: boolean;
  canvasBg: string;
  cardBg: string;
  subSurfaceBg: string;
  sidebarHeaderBg: string;
  borderColor: string;
  borderWidth: '1px' | '2px';
  textPrimary: string;
  textSecondary: string;
  primaryHex: string;
  hoverHex: string;
  buttonTextHex: string;
  fontFamily: ThemeFontId;
  fontScale: ThemeFontScale;
  radiusMode: ThemeRadiusMode;
  createdAt: string;
  updatedAt: string;
  createdByName?: string;
}

export interface ResolvedTemplateDesignTokens {
  templateId: string;
  isCustomTemplate: boolean;
  customTemplate?: CustomThemeTemplate;
  name: string;
  subtitle: string;
  isLight: boolean;
  canvasBg: string;
  cardBg: string;
  subSurfaceBg: string;
  sidebarHeaderBg: string;
  borderColor: string;
  borderWidth: '1px' | '2px';
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accentPrimary: string;
  accentHover: string;
  accentSoft: string;
  accentBorder: string;
  accentText: string;
  buttonTextHex: string;
}

export type AiAssistantMode = 'off' | 'advisory_only' | 'advisory_and_booking';

export interface SubscriberAiAssistantConfig {
  mode: AiAssistantMode;
  assistantName?: string;
  welcomeMessage?: string;
  customInstructions?: string;
}

export interface StorefrontCollectionPreference {
  collectionId: string;
  visible: boolean;
  order: number;
}

export interface SubscriberSiteSettings {
  ownerId: string;
  siteName: string;
  siteTagline: string;
  domain: string;
  logoUrl: string;
  logoFileName?: string;
  coverImageUrl: string;
  coverImageFileName?: string;
  contactPhone: string;
  contactWhatsapp: string;
  contactEmail: string;
  city: string;
  address: string;
  sitePolicy: string;
  cancellationPolicySummary: string;
  privacyPolicySummary: string;
  aiAssistant?: SubscriberAiAssistantConfig;
  collectionPreferences?: StorefrontCollectionPreference[];
  updatedAt?: string;
  updatedByName?: string;
}

export interface ThemeTemplateMeta {
  id: BuiltInThemeTemplateId;
  name: string;
  subtitle: string;
  isLight: boolean;
  previewBg: string;
  previewCard: string;
  previewBorder: string;
  previewSubSurface: string;
  previewSidebarBg: string;
  previewTextPrimary: string;
  previewTextSecondary: string;
  previewBrandBadge?: string;
  recommendedColorPreset?: ThemeColorPresetId;
  recommendedFontFamily?: ThemeFontId;
  recommendedRadiusMode?: ThemeRadiusMode;
}

export const THEME_TEMPLATES: ThemeTemplateMeta[] = [
  {
    id: 'calm_daylight',
    name: 'التصميم الهادئ المريح للعين (الافتراضي)',
    subtitle: 'خلفية رمادية معدنية لطيفة خالية من التوهج مع تباين مريح للعمل الطويل',
    isLight: true,
    previewBg: '#eef2f6',
    previewCard: '#f9fbfd',
    previewBorder: '#d4dde8',
    previewSubSurface: '#e5ebf2',
    previewSidebarBg: '#f5f8fb',
    previewTextPrimary: '#1e293b',
    previewTextSecondary: '#475569',
    previewBrandBadge: 'مريح للعين',
    recommendedColorPreset: 'calm_ocean',
    recommendedFontFamily: 'Tajawal',
    recommendedRadiusMode: 'balanced'
  },
  {
    id: 'classic_dark',
    name: 'القالب القياسي الداكن (الأزرق والأسود)',
    subtitle: 'واجهة داكنة عالية التباين باللونين الأزرق والأسود لعرض الأنشطة والرحلات',
    isLight: false,
    previewBg: '#020617',
    previewCard: '#0f172a',
    previewBorder: '#1e293b',
    previewSubSurface: '#1e293b',
    previewSidebarBg: '#020617',
    previewTextPrimary: '#f8fafc',
    previewTextSecondary: '#94a3b8'
  },
  {
    id: 'coastal_compact',
    name: 'القالب البحري المدمج',
    subtitle: 'خلفية محيطية عميقة بمساحات مريحة لصفحة أنشطة المشترك',
    isLight: false,
    previewBg: '#06131f',
    previewCard: '#0b2033',
    previewBorder: '#163854',
    previewSubSurface: '#102a42',
    previewSidebarBg: '#06131f',
    previewTextPrimary: '#f1f5f9',
    previewTextSecondary: '#93c5fd'
  },
  {
    id: 'resort_modern',
    name: 'قالب المنتجعات الملكي',
    subtitle: 'طابع ليلي دافئ مخصص للرحلات والضيافة الفاخرة',
    isLight: false,
    previewBg: '#0d0f17',
    previewCard: '#161a26',
    previewBorder: '#283044',
    previewSubSurface: '#1f2536',
    previewSidebarBg: '#0d0f17',
    previewTextPrimary: '#f8fafc',
    previewTextSecondary: '#a1a8bd'
  },
  {
    id: 'luxury_light',
    name: 'القالب الفاخر الفاتح',
    subtitle: 'واجهة نهارية مشرقة بنقاء بصري عالي الوضوح لصفحة العملاء',
    isLight: true,
    previewBg: '#f1f5f9',
    previewCard: '#ffffff',
    previewBorder: '#cbd5e1',
    previewSubSurface: '#e2e8f0',
    previewSidebarBg: '#ffffff',
    previewTextPrimary: '#0f172a',
    previewTextSecondary: '#475569'
  },
  {
    id: 'my_eand',
    name: 'قالب ماي إي آند — My e& (اتصالات)',
    subtitle: 'تصميم عصري مستوحى من تطبيق My e& ببطاقات ناصعة البياض وألوان علامة مميزة',
    isLight: true,
    previewBg: '#f5f6f8',
    previewCard: '#ffffff',
    previewBorder: '#e2e5ec',
    previewSubSurface: '#eef0f4',
    previewSidebarBg: '#ffffff',
    previewTextPrimary: '#111317',
    previewTextSecondary: '#4b5563',
    previewBrandBadge: 'My e& · عروض وباقات',
    recommendedColorPreset: 'e_and_red',
    recommendedFontFamily: 'Cairo',
    recommendedRadiusMode: 'rounded'
  }
];

export interface ThemeColorPresetMeta {
  id: Exclude<ThemeColorPresetId, 'custom'>;
  name: string;
  primaryHex: string;
  hoverHex: string;
  softHex: string;
  borderHex: string;
  textHex: string;
}

export const THEME_COLOR_PRESETS: ThemeColorPresetMeta[] = [
  {
    id: 'calm_ocean',
    name: 'بحري هادئ (مريح)',
    primaryHex: '#16697a',
    hoverHex: '#125664',
    softHex: 'rgba(22, 105, 122, 0.11)',
    borderHex: 'rgba(22, 105, 122, 0.30)',
    textHex: '#67c6d4'
  },
  {
    id: 'cyan',
    name: 'سيان محيطي',
    primaryHex: '#0891b2',
    hoverHex: '#06b6d4',
    softHex: 'rgba(6, 182, 212, 0.16)',
    borderHex: 'rgba(6, 182, 212, 0.38)',
    textHex: '#67e8f9'
  },
  {
    id: 'emerald',
    name: 'زمردي فاخر',
    primaryHex: '#059669',
    hoverHex: '#10b981',
    softHex: 'rgba(16, 185, 129, 0.16)',
    borderHex: 'rgba(16, 185, 129, 0.38)',
    textHex: '#6ee7b7'
  },
  {
    id: 'amber',
    name: 'كهرماني ذهبي',
    primaryHex: '#d97706',
    hoverHex: '#f59e0b',
    softHex: 'rgba(245, 158, 11, 0.16)',
    borderHex: 'rgba(245, 158, 11, 0.38)',
    textHex: '#fcd34d'
  },
  {
    id: 'violet',
    name: 'بنفسجي ملكي',
    primaryHex: '#7c3aed',
    hoverHex: '#8b5cf6',
    softHex: 'rgba(139, 92, 246, 0.16)',
    borderHex: 'rgba(139, 92, 246, 0.38)',
    textHex: '#c4b5fd'
  },
  {
    id: 'rose',
    name: 'ياقوتي دافئ',
    primaryHex: '#e11d48',
    hoverHex: '#f43f5e',
    softHex: 'rgba(244, 63, 94, 0.16)',
    borderHex: 'rgba(244, 63, 94, 0.38)',
    textHex: '#fda4af'
  },
  {
    id: 'e_and_red',
    name: 'أحمر ماي إي آند (e&)',
    primaryHex: '#e00800',
    hoverHex: '#c40700',
    softHex: 'rgba(224, 8, 0, 0.14)',
    borderHex: 'rgba(224, 8, 0, 0.35)',
    textHex: '#ff4d4d'
  }
];

export interface ThemeFontMeta {
  id: ThemeFontId;
  name: string;
  description: string;
  sample: string;
}

export const THEME_FONTS: ThemeFontMeta[] = [
  {
    id: 'Tajawal',
    name: 'Tajawal · تجوال',
    description: 'الخط الافتراضي الواضح والمتوازن لبطاقات الأنشطة والجداول',
    sample: 'تجربة سياحية بحرية متكاملة'
  },
  {
    id: 'Cairo',
    name: 'Cairo · كايرو',
    description: 'خط هندسي حديث وعريض مناسب للعناوين وصفحة العملاء',
    sample: 'تجربة سياحية بحرية متكاملة'
  },
  {
    id: 'IBM Plex Sans Arabic',
    name: 'IBM Plex Arabic · آي بي إم',
    description: 'خط مؤسسي دقيق القراءة مثالي للأسعار والتفاصيل',
    sample: 'تجربة سياحية بحرية متكاملة'
  },
  {
    id: 'Almarai',
    name: 'Almarai · المراعي',
    description: 'خط عربي عصري مدمج ومريح للقراءة السريعة',
    sample: 'تجربة سياحية بحرية متكاملة'
  },
  {
    id: 'Readex Pro',
    name: 'Readex Pro · ريدكس برو',
    description: 'خط ناعم بمسافات متناسقة للبطاقات والعروض',
    sample: 'تجربة سياحية بحرية متكاملة'
  }
];

function parseHexColor(hex?: string): { r: number; g: number; b: number } | null {
  const clean = (hex || '').trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}

function clampChannel(val: number): number {
  return Math.max(0, Math.min(255, Math.round(val)));
}

function isValidHex6(val?: string): val is string {
  return Boolean(val && /^#[0-9a-fA-F]{6}$/.test(val.trim()));
}

const LIGHT_MODE_PRESET_TEXT_HEX: Record<Exclude<ThemeColorPresetId, 'custom'>, string> = {
  calm_ocean: '#135866',
  cyan: '#0e7490',
  emerald: '#047857',
  amber: '#b45309',
  violet: '#6d28d9',
  rose: '#be123c',
  e_and_red: '#d90429'
};

export function resolveThemeAccentPalette(
  theme: OwnerThemeSettings,
  isLightTemplate?: boolean
): {
  primaryHex: string;
  hoverHex: string;
  softHex: string;
  borderHex: string;
  textHex: string;
  name: string;
} {
  if (theme.colorPreset === 'custom') {
    const customPrimary = isValidHex6(theme.customPrimaryHex)
      ? theme.customPrimaryHex.trim()
      : '#0891b2';
    const rgb = parseHexColor(customPrimary) || { r: 8, g: 145, b: 178 };
    const hoverRgb = isLightTemplate
      ? {
          r: clampChannel(rgb.r * 0.85),
          g: clampChannel(rgb.g * 0.85),
          b: clampChannel(rgb.b * 0.85)
        }
      : {
          r: clampChannel(rgb.r + 22),
          g: clampChannel(rgb.g + 22),
          b: clampChannel(rgb.b + 22)
        };
    const lightTextRgb = {
      r: clampChannel(rgb.r + (255 - rgb.r) * 0.45),
      g: clampChannel(rgb.g + (255 - rgb.g) * 0.45),
      b: clampChannel(rgb.b + (255 - rgb.b) * 0.45)
    };
    const toHex = (c: { r: number; g: number; b: number }) =>
      `#${c.r.toString(16).padStart(2, '0')}${c.g.toString(16).padStart(2, '0')}${c.b
        .toString(16)
        .padStart(2, '0')}`;
    const resolvedTextHex = isValidHex6(theme.customSecondaryHex)
      ? theme.customSecondaryHex.trim()
      : isLightTemplate
        ? customPrimary
        : toHex(lightTextRgb);

    return {
      name: `لون مخصص (${customPrimary})`,
      primaryHex: customPrimary,
      hoverHex: toHex(hoverRgb),
      softHex: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${isLightTemplate ? '0.10' : '0.16'})`,
      borderHex: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${isLightTemplate ? '0.32' : '0.38'})`,
      textHex: resolvedTextHex
    };
  }

  const preset =
    THEME_COLOR_PRESETS.find((p) => p.id === theme.colorPreset) || THEME_COLOR_PRESETS[0];
  if (isLightTemplate) {
    const rgb = parseHexColor(preset.primaryHex) || { r: 8, g: 145, b: 178 };
    return {
      ...preset,
      softHex: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.10)`,
      borderHex: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.30)`,
      textHex: LIGHT_MODE_PRESET_TEXT_HEX[preset.id] || preset.primaryHex
    };
  }
  return preset;
}

export function resolveTemplateDesignTokens(
  theme: OwnerThemeSettings,
  customTemplates: CustomThemeTemplate[] = []
): ResolvedTemplateDesignTokens {
  const customTpl = customTemplates.find((t) => t.id === theme.templateId);
  if (customTpl) {
    const isLight = customTpl.isLight;
    const useCustomTemplateColors = theme.colorPreset === 'custom' && !isValidHex6(theme.customPrimaryHex);
    const accent = useCustomTemplateColors
      ? (() => {
          const rgb = parseHexColor(customTpl.primaryHex) || { r: 8, g: 145, b: 178 };
          return {
            primaryHex: customTpl.primaryHex,
            hoverHex: customTpl.hoverHex,
            softHex: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${isLight ? '0.11' : '0.16'})`,
            borderHex: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${isLight ? '0.32' : '0.38'})`,
            textHex: customTpl.primaryHex
          };
        })()
      : resolveThemeAccentPalette(
          theme.colorPreset === 'custom'
            ? theme
            : theme,
          isLight
        );

    const effectiveAccentPrimary =
      theme.colorPreset === 'custom'
        ? isValidHex6(theme.customPrimaryHex)
          ? theme.customPrimaryHex.trim()
          : customTpl.primaryHex
        : accent.primaryHex;
    const effectiveAccentHover =
      theme.colorPreset === 'custom'
        ? isValidHex6(theme.customPrimaryHex) && theme.customPrimaryHex.trim().toLowerCase() !== customTpl.primaryHex.toLowerCase()
          ? accent.hoverHex
          : customTpl.hoverHex
        : accent.hoverHex;
    const effRgb = parseHexColor(effectiveAccentPrimary) || { r: 8, g: 145, b: 178 };

    return {
      templateId: customTpl.id,
      isCustomTemplate: true,
      customTemplate: customTpl,
      name: customTpl.name,
      subtitle: customTpl.subtitle,
      isLight,
      canvasBg: customTpl.canvasBg,
      cardBg: customTpl.cardBg,
      subSurfaceBg: customTpl.subSurfaceBg,
      sidebarHeaderBg: customTpl.sidebarHeaderBg,
      borderColor: customTpl.borderColor,
      borderWidth: customTpl.borderWidth || '1px',
      textPrimary: customTpl.textPrimary,
      textSecondary: customTpl.textSecondary,
      textMuted: customTpl.textSecondary,
      accentPrimary: effectiveAccentPrimary,
      accentHover: effectiveAccentHover,
      accentSoft: `rgba(${effRgb.r}, ${effRgb.g}, ${effRgb.b}, ${isLight ? '0.11' : '0.16'})`,
      accentBorder: `rgba(${effRgb.r}, ${effRgb.g}, ${effRgb.b}, ${isLight ? '0.32' : '0.38'})`,
      accentText: isLight ? effectiveAccentPrimary : accent.textHex,
      buttonTextHex: customTpl.buttonTextHex || '#ffffff'
    };
  }

  const builtIn = THEME_TEMPLATES.find((t) => t.id === theme.templateId) || THEME_TEMPLATES[0];
  const accent = resolveThemeAccentPalette(theme, builtIn.isLight);
  return {
    templateId: builtIn.id,
    isCustomTemplate: false,
    name: builtIn.name,
    subtitle: builtIn.subtitle,
    isLight: builtIn.isLight,
    canvasBg: builtIn.previewBg,
    cardBg: builtIn.previewCard,
    subSurfaceBg: builtIn.previewSubSurface,
    sidebarHeaderBg: builtIn.previewSidebarBg,
    borderColor: builtIn.previewBorder,
    borderWidth: '1px',
    textPrimary: builtIn.previewTextPrimary,
    textSecondary: builtIn.previewTextSecondary,
    textMuted: builtIn.isLight ? '#64748b' : '#64748b',
    accentPrimary: accent.primaryHex,
    accentHover: accent.hoverHex,
    accentSoft: accent.softHex,
    accentBorder: accent.borderHex,
    accentText: accent.textHex,
    buttonTextHex: '#ffffff'
  };
}

export function createDefaultCustomTemplateDraft(
  ownerId: string,
  createdByName?: string,
  mode: 'light' | 'dark' = 'light'
): Omit<CustomThemeTemplate, 'id' | 'createdAt' | 'updatedAt'> {
  if (mode === 'dark') {
    return {
      ownerId,
      name: 'قالب ليلي مخصص',
      subtitle: 'تصميم خاص بخلفيات داكنة وحدود واضحة لصفحة العملاء',
      isLight: false,
      canvasBg: '#090d16',
      cardBg: '#121826',
      subSurfaceBg: '#1b2436',
      sidebarHeaderBg: '#090d16',
      borderColor: '#29354d',
      borderWidth: '1px',
      textPrimary: '#f8fafc',
      textSecondary: '#94a3b8',
      primaryHex: '#0891b2',
      hoverHex: '#06b6d4',
      buttonTextHex: '#ffffff',
      fontFamily: 'Cairo',
      fontScale: 'standard',
      radiusMode: 'rounded',
      createdByName
    };
  }
  return {
    ownerId,
    name: 'قالب علامة تجارية حديث',
    subtitle: 'تصميم ناصع بخلفيات متناسقة وخطوط عربية واضحة لصفحة العملاء',
    isLight: true,
    canvasBg: '#f5f6f8',
    cardBg: '#ffffff',
    subSurfaceBg: '#eef1f6',
    sidebarHeaderBg: '#ffffff',
    borderColor: '#e2e6ee',
    borderWidth: '1px',
    textPrimary: '#111827',
    textSecondary: '#4b5563',
    primaryHex: '#e00800',
    hoverHex: '#b91c1c',
    buttonTextHex: '#ffffff',
    fontFamily: 'Cairo',
    fontScale: 'standard',
    radiusMode: 'rounded',
    createdByName
  };
}

export const BLUE_BLACK_CLASSIC_SAVED_TEMPLATE: CustomThemeTemplate = {
  id: 'saved-blue-black-classic',
  ownerId: 'shared',
  name: 'تصميم اللون الأزرق والأسود معا',
  subtitle: 'التصميم الكلاسيكي السابق باللونين الأزرق والأسود الداكن — محفوظ للرجوع إليه في أي وقت',
  isLight: false,
  canvasBg: '#020617',
  cardBg: '#0f172a',
  subSurfaceBg: '#1e293b',
  sidebarHeaderBg: '#020617',
  borderColor: '#1e293b',
  borderWidth: '1px',
  textPrimary: '#f8fafc',
  textSecondary: '#94a3b8',
  primaryHex: '#0891b2',
  hoverHex: '#06b6d4',
  buttonTextHex: '#ffffff',
  fontFamily: 'Tajawal',
  fontScale: 'standard',
  radiusMode: 'balanced',
  createdAt: 'محفوظ تلقائياً',
  updatedAt: 'نسخة مرجعية للتصميم السابق',
  createdByName: 'إدارة المنصة'
};

export function getDefaultOwnerTheme(userId: string): OwnerThemeSettings {
  if (userId === 'user-mohamed' || userId === 'usr-mohamed') {
    return {
      userId,
      templateId: 'calm_daylight',
      colorPreset: 'emerald',
      fontFamily: 'Cairo',
      fontScale: 'standard',
      radiusMode: 'balanced'
    };
  }
  if (userId === 'user-tarek' || userId === 'usr-tarek') {
    return {
      userId,
      templateId: 'calm_daylight',
      colorPreset: 'calm_ocean',
      fontFamily: 'IBM Plex Sans Arabic',
      fontScale: 'standard',
      radiusMode: 'rounded'
    };
  }
  return {
    userId,
    templateId: 'calm_daylight',
    colorPreset: 'calm_ocean',
    fontFamily: 'Tajawal',
    fontScale: 'standard',
    radiusMode: 'balanced'
  };
}

function buildDomainSlug(seed: string, fallbackId: string): string {
  const ascii = (seed || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (ascii.length >= 3) return `${ascii}.sanosa.travel`;
  const idClean = (fallbackId || 'partner')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${idClean || 'partner'}.sanosa.travel`;
}

export function getDefaultSubscriberSiteSettings(
  owner?: Partial<AppUser> | null
): SubscriberSiteSettings {
  const ownerId = owner?.id || 'user-ahmed';
  if (ownerId === 'user-mohamed') {
    return {
      ownerId,
      siteName: owner?.companyName || 'رد سي إكستريم للرحلات والسفاري',
      siteTagline:
        'مغامرات السفاري والبيتش باجي والرحلات البحرية في البحر الأحمر بإشراف مباشر وحجز فوري.',
      domain: 'redsea-extreme.sanosa.travel',
      logoUrl: '',
      coverImageUrl: '',
      contactPhone: owner?.phone || '+201011883390',
      contactWhatsapp: owner?.phone || '+201011883390',
      contactEmail: owner?.email || 'mohamed.abdelrahman@sanosa.com',
      city: 'الغردقة',
      address: 'طريق الممشى السياحي · الغردقة، البحر الأحمر',
      sitePolicy:
        'تُقدَّم جميع رحلات رد سي إكستريم بقيادة مرشدين معتمدين وبمعايير السلامة الكاملة، مع تأكيد فوري للتذاكر الإلكترونية وحضور العميل قبل موعد التحرك بـ 15 دقيقة.',
      cancellationPolicySummary:
        'إلغاء مجاني واسترداد 100% قبل الموعد بـ 24 ساعة فأكثر · استرداد 50% قبل 12–24 ساعة · غير قابل للاسترداد قبل أقل من 12 ساعة.',
      privacyPolicySummary:
        'تُستخدم بيانات الحجز ورقم الهاتف لتأكيد التذكرة وتنسيق الاستقبال الفندقي فقط ولا تتم مشاركتها مع أي طرف خارجي.',
      aiAssistant: {
        mode: 'advisory_and_booking',
        assistantName: 'مستشار رد سي الذكي',
        welcomeMessage: '',
        customInstructions: ''
      }
    };
  }
  if (ownerId === 'user-tarek') {
    return {
      ownerId,
      siteName: owner?.companyName || 'بلو أوشن للغوص والأنشطة البحرية',
      siteTagline: 'رحلات اليخوت والغوص والسنوركلينج في أرقى جزر البحر الأحمر.',
      domain: 'blueocean.sanosa.travel',
      logoUrl: '',
      coverImageUrl: '',
      contactPhone: owner?.phone || '+201055667788',
      contactWhatsapp: owner?.phone || '+201055667788',
      contactEmail: owner?.email || 'tarek.seweify@sanosa.com',
      city: 'الغردقة',
      address: 'مارينا الغردقة الجديدة · البحر الأحمر',
      sitePolicy:
        'تلتزم بلو أوشن بتوفير معدات غوص معتمدة وفحص دوري للقوارب واليخوت مع إمكانية إعادة جدولة الرحلة مجاناً في حال سوء الأحوال الجوية.',
      cancellationPolicySummary:
        'استرداد كامل قبل 24 ساعة · تعديل مجاني للموعد قبل 12 ساعة · استرداد 100% في حالة الإلغاء الجوي.',
      privacyPolicySummary:
        'تخضع بيانات السائحين وجوازات السفر لحماية صارمة ولا تطلع عليها سوى الجهات المنظمة لتصاريح المارينا.',
      aiAssistant: {
        mode: 'advisory_and_booking',
        assistantName: 'مستشار بلو أوشن للغوص واليخوت',
        welcomeMessage: '',
        customInstructions: ''
      }
    };
  }
  if (ownerId === 'user-ahmed') {
    return {
      ownerId,
      siteName: owner?.companyName || 'الشناوي مارين · SanoSa Travel',
      siteTagline:
        'منصة حجز اليخوت والرحلات البحرية والسفاري وتجارب البحر الأحمر بأسعار شفافة وتذاكر إلكترونية فورية.',
      domain: 'sanosa.travel',
      logoUrl: '',
      coverImageUrl: '',
      contactPhone: owner?.phone || '+201099234812',
      contactWhatsapp: owner?.phone || '+201099234812',
      contactEmail: owner?.email || 'ahmed.shennawy@sanosa.com',
      city: 'الغردقة',
      address: 'مارينا اليخوت الرئيسية · الغردقة، مصر',
      sitePolicy:
        'تضمن المنصة شفافية الأسعار حسب الجنسية وتأكيد التذاكر الإلكترونية الموثقة بالكود ورقم الهاتف مع دعم مباشر طوال أيام الأسبوع.',
      cancellationPolicySummary:
        'قبل 24 ساعة فأكثر: استرداد كامل 100% · من 12 إلى 24 ساعة: استرداد 50% · أقل من 12 ساعة: غير قابل للاسترداد.',
      privacyPolicySummary:
        'بيانات حجوزاتك وتذاكرك محمية ولا تُعرض إلا برقم الهاتف وكود الحجز أو من خلال حسابك الشخصي.',
      aiAssistant: {
        mode: 'advisory_and_booking',
        assistantName: 'مساعد SanoSa الذكي للحجز والعروض',
        welcomeMessage: '',
        customInstructions: ''
      }
    };
  }

  return {
    ownerId,
    siteName: owner?.companyName || owner?.name || 'بوابة المشترك السياحية',
    siteTagline: 'احجز أفضل الأنشطة والرحلات السياحية مباشرة مع تأكيد فوري وتذاكر إلكترونية.',
    domain: buildDomainSlug(owner?.email?.split('@')[0] || owner?.name || '', ownerId),
    logoUrl: '',
    coverImageUrl: '',
    contactPhone: owner?.phone || '+201000000000',
    contactWhatsapp: owner?.phone || '+201000000000',
    contactEmail: owner?.email || '',
    city: 'الغردقة',
    address: '',
    sitePolicy:
      'تُطبّق شروط الحجز والتشغيل الخاصة بمقدم الخدمة، ويُرجى الالتزام بموعد التجمع المحدد في التذكرة الإلكترونية.',
    cancellationPolicySummary:
      'قبل 24 ساعة فأكثر: استرداد كامل 100% · من 12 إلى 24 ساعة: استرداد 50% · أقل من 12 ساعة: غير قابل للاسترداد.',
    privacyPolicySummary:
      'تُحفظ بيانات العميل بسرية تامة وتُستخدم حصرياً لتأكيد الحجز وتنسيق التحركات.',
    aiAssistant: {
      mode: 'advisory_and_booking',
      assistantName: 'مساعد الحجز الذكي',
      welcomeMessage: '',
      customInstructions: ''
    }
  };
}
