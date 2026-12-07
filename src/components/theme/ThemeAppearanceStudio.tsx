import React, { useState } from 'react';
import {
  Palette,
  Layout,
  Type,
  Check,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  UserCheck,
  Globe,
  Eye,
  Pipette,
  PlusCircle,
  Edit3,
  Trash2,
  Save,
  Copy,
  X
} from 'lucide-react';
import type { AppUser } from '../../types/auth';
import {
  CustomThemeTemplate,
  OwnerThemeSettings,
  resolveTemplateDesignTokens,
  SubscriberSiteSettings,
  THEME_COLOR_PRESETS,
  THEME_FONTS,
  THEME_TEMPLATES,
  ThemeFontScale,
  ThemeRadiusMode
} from '../../types/theme';

interface ThemeAppearanceStudioProps {
  currentUser: AppUser;
  currentTheme: OwnerThemeSettings;
  customTemplates?: CustomThemeTemplate[];
  siteSettings?: SubscriberSiteSettings;
  onUpdateTheme: (patch: Partial<OwnerThemeSettings>) => void;
  onResetTheme: () => void;
  onSaveCustomTemplate?: (
    draft: Omit<CustomThemeTemplate, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
    applyImmediately?: boolean
  ) => CustomThemeTemplate;
  onNavigateToSiteSettings?: () => void;
  onNavigateToTemplateDesigner?: () => void;
  onEditCustomTemplate?: (templateId: string) => void;
  onDeleteCustomTemplate?: (templateId: string) => void;
  onPreviewStorefront?: () => void;
}

const FONT_SCALE_OPTIONS: Array<{ id: ThemeFontScale; label: string; desc: string }> = [
  { id: 'compact', label: 'مكثف (Compact)', desc: 'عرض صفوف وبيانات أكثر في الشاشة' },
  { id: 'standard', label: 'قياسي متوازن', desc: 'الحجم الافتراضي المريح للعمل اليومي' },
  { id: 'comfortable', label: 'مريح كبير', desc: 'وضوح إضافي للنصوص والعناوين' }
];

const RADIUS_OPTIONS: Array<{ id: ThemeRadiusMode; label: string }> = [
  { id: 'sharp', label: 'زوايا حادة عصرية' },
  { id: 'balanced', label: 'زوايا متوازنة' },
  { id: 'rounded', label: 'زوايا دائرية ناعمة' }
];

export const ThemeAppearanceStudio: React.FC<ThemeAppearanceStudioProps> = ({
  currentUser,
  currentTheme,
  customTemplates = [],
  siteSettings,
  onUpdateTheme,
  onResetTheme,
  onSaveCustomTemplate,
  onNavigateToSiteSettings,
  onNavigateToTemplateDesigner,
  onEditCustomTemplate,
  onDeleteCustomTemplate,
  onPreviewStorefront
}) => {
  const [savedBanner, setSavedBanner] = useState('');
  const [hasEditedTemplate, setHasEditedTemplate] = useState(false);
  const [saveAsModalOpen, setSaveAsModalOpen] = useState(false);
  const [saveAsName, setSaveAsName] = useState('');
  const [saveAsSubtitle, setSaveAsSubtitle] = useState('');
  const [saveAsApplyImmediately, setSaveAsApplyImmediately] = useState(true);
  const [saveAsError, setSaveAsError] = useState('');

  const notifySaved = (msg: string) => {
    setSavedBanner(msg);
    setTimeout(() => setSavedBanner(''), 3200);
  };

  const resolvedTokens = resolveTemplateDesignTokens(currentTheme, customTemplates);
  const customHexValue = /^#[0-9a-fA-F]{6}$/.test((currentTheme.customPrimaryHex || '').trim())
    ? currentTheme.customPrimaryHex!.trim()
    : '#0891b2';

  const activeCustomTpl = customTemplates.find((t) => t.id === currentTheme.templateId);
  const activeBuiltInTpl =
    THEME_TEMPLATES.find((t) => t.id === currentTheme.templateId) || THEME_TEMPLATES[0];

  const differsFromBaseTemplate = activeCustomTpl
    ? currentTheme.fontFamily !== activeCustomTpl.fontFamily ||
      currentTheme.fontScale !== activeCustomTpl.fontScale ||
      currentTheme.radiusMode !== activeCustomTpl.radiusMode ||
      currentTheme.colorPreset !== 'custom' ||
      (currentTheme.customPrimaryHex || '').trim().toLowerCase() !==
        activeCustomTpl.primaryHex.trim().toLowerCase()
    : currentTheme.colorPreset !== (activeBuiltInTpl.recommendedColorPreset || 'cyan') ||
      currentTheme.fontFamily !== (activeBuiltInTpl.recommendedFontFamily || 'Tajawal') ||
      currentTheme.fontScale !== 'standard' ||
      currentTheme.radiusMode !== (activeBuiltInTpl.recommendedRadiusMode || 'balanced');

  const showSaveAsButton = Boolean(onSaveCustomTemplate) && (hasEditedTemplate || differsFromBaseTemplate);

  const openSaveAsModal = () => {
    setSaveAsName(`${resolvedTokens.name} (نسخة معدّلة)`);
    setSaveAsSubtitle(
      `نسخة مخصصة من ${resolvedTokens.name} · خط ${currentTheme.fontFamily}`
    );
    setSaveAsApplyImmediately(true);
    setSaveAsError('');
    setSaveAsModalOpen(true);
  };

  const handleConfirmSaveAs = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveCustomTemplate) return;
    const trimmedName = saveAsName.trim();
    if (!trimmedName) {
      setSaveAsError('يرجى إدخال اسم القالب الجديد قبل الحفظ.');
      return;
    }

    const saved = onSaveCustomTemplate(
      {
        ownerId: currentUser.id,
        name: trimmedName,
        subtitle:
          saveAsSubtitle.trim() ||
          `قالب مخصص محفوظ من تعديلات ${resolvedTokens.name}`,
        isLight: resolvedTokens.isLight,
        canvasBg: resolvedTokens.canvasBg,
        cardBg: resolvedTokens.cardBg,
        subSurfaceBg: resolvedTokens.subSurfaceBg,
        sidebarHeaderBg: resolvedTokens.sidebarHeaderBg,
        borderColor: resolvedTokens.borderColor,
        borderWidth: resolvedTokens.borderWidth,
        textPrimary: resolvedTokens.textPrimary,
        textSecondary: resolvedTokens.textSecondary,
        primaryHex: resolvedTokens.accentPrimary,
        hoverHex: resolvedTokens.accentHover,
        buttonTextHex: resolvedTokens.buttonTextHex,
        fontFamily: currentTheme.fontFamily,
        fontScale: currentTheme.fontScale,
        radiusMode: currentTheme.radiusMode,
        createdByName: currentUser.name
      },
      saveAsApplyImmediately
    );

    setSaveAsModalOpen(false);
    setHasEditedTemplate(false);
    setSaveAsError('');
    notifySaved(
      saveAsApplyImmediately
        ? `✓ تم حفظ القالب الجديد «${saved.name}» وإضافته لقائمة القوالب وتفعيله`
        : `✓ تم حفظ القالب الجديد «${saved.name}» في قائمة القوالب المصممة`
    );
  };

  const displaySiteName = siteSettings?.siteName || currentUser.companyName;
  const displayDomain = siteSettings?.domain || 'partner.sanosa.travel';

  return (
    <div className="space-y-6 text-right max-w-[1380px] mx-auto" dir="rtl">
      {/* Studio Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-cyan-400 font-semibold mb-1">
            <Palette className="w-4 h-4" />
            <span>إعدادات الموقع للمشترك · اختيار القالب والألوان لصفحة العملاء</span>
          </div>
          <h2 className="text-lg md:text-xl font-bold text-white flex flex-wrap items-center gap-2.5">
            <span>القوالب والألوان والخطوط لموقع العملاء</span>
            <span className="inline-flex items-center gap-1.5 text-xs bg-cyan-950 text-cyan-300 border border-cyan-800/50 px-3 py-0.5 rounded-full">
              <UserCheck className="w-3.5 h-3.5" />
              <span>موقع: {displaySiteName}</span>
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            اختر القالب الجاهز أو أحد القوالب التي صممتها في «إضافة قالب» ليُطبّق فوراً على صفحة عملاء {currentUser.name} ({displaySiteName}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedBanner && (
            <div className="bg-emerald-950/80 border border-emerald-500/50 text-emerald-200 px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>{savedBanner}</span>
            </div>
          )}

          {showSaveAsButton && (
            <button
              type="button"
              onClick={openSaveAsModal}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow"
            >
              <Save className="w-3.5 h-3.5" />
              <span>حفظ القالب باسم</span>
            </button>
          )}

          {onNavigateToTemplateDesigner && (
            <button
              type="button"
              onClick={onNavigateToTemplateDesigner}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-emerald-300 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>إضافة قالب جديد</span>
            </button>
          )}

          {onNavigateToSiteSettings && (
            <button
              type="button"
              onClick={onNavigateToSiteSettings}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>البيانات الأساسية للموقع</span>
            </button>
          )}

          {onPreviewStorefront && (
            <button
              type="button"
              onClick={onPreviewStorefront}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>معاينة صفحة العملاء</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onResetTheme();
              setHasEditedTemplate(false);
              notifySaved(`✓ تم استعادة القالب والألوان الافتراضية لموقع ${displaySiteName}`);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
            <span>استعادة الافتراضي</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Controls Column */}
        <div className="xl:col-span-8 space-y-6">
          {/* 1. القوالب (Templates) */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Layout className="w-4 h-4 text-cyan-400" />
                <span>1. اختيار قالب صفحة العملاء والأنشطة (Templates)</span>
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400">يطبّق على موقع المشترك وعملائه</span>
                {onNavigateToTemplateDesigner && (
                  <button
                    type="button"
                    onClick={onNavigateToTemplateDesigner}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-600/25 text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    <PlusCircle className="w-3 h-3" />
                    <span>تصميم قالب خاص</span>
                  </button>
                )}
              </div>
            </div>

            {customTemplates.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-cyan-300">
                  <span>القوالب المصممة بواسطتك ({customTemplates.length})</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {customTemplates.map((tpl) => {
                    const isSelected = currentTheme.templateId === tpl.id;
                    return (
                      <div
                        key={tpl.id}
                        className={`text-right p-3.5 rounded-xl border transition-all space-y-3 ${
                          isSelected
                            ? 'bg-cyan-950/35 border-cyan-400 ring-1 ring-cyan-500/40'
                            : 'bg-slate-950/80 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateTheme({
                              templateId: tpl.id,
                              colorPreset: 'custom',
                              customPrimaryHex: tpl.primaryHex,
                              customSecondaryHex: tpl.primaryHex,
                              fontFamily: tpl.fontFamily,
                              fontScale: tpl.fontScale,
                              radiusMode: tpl.radiusMode
                            });
                            setHasEditedTemplate(false);
                            notifySaved(`✓ تم تفعيل القالب المصمم «${tpl.name}» لموقع ${displaySiteName}`);
                          }}
                          className="w-full text-right space-y-3 cursor-pointer"
                        >
                          <div
                            className="h-20 rounded-lg border p-2.5 flex gap-2 overflow-hidden relative"
                            style={{
                              backgroundColor: tpl.canvasBg,
                              borderColor: tpl.borderColor,
                              borderWidth: tpl.borderWidth
                            }}
                          >
                            <span
                              className="absolute left-2 top-2 text-[9px] font-bold px-1.5 py-0.5 rounded-full"
                              style={{
                                backgroundColor: tpl.primaryHex,
                                color: tpl.buttonTextHex
                              }}
                            >
                              قالب مصمم
                            </span>
                            <div
                              className="w-10 rounded border shrink-0"
                              style={{
                                backgroundColor: tpl.sidebarHeaderBg,
                                borderColor: tpl.borderColor
                              }}
                            />
                            <div className="flex-1 space-y-1.5">
                              <div
                                className="h-3 w-2/3 rounded"
                                style={{ backgroundColor: tpl.primaryHex }}
                              />
                              <div className="grid grid-cols-2 gap-1.5">
                                <div
                                  className="h-8 rounded border"
                                  style={{
                                    backgroundColor: tpl.cardBg,
                                    borderColor: tpl.borderColor
                                  }}
                                />
                                <div
                                  className="h-8 rounded border"
                                  style={{
                                    backgroundColor: tpl.subSurfaceBg,
                                    borderColor: tpl.borderColor
                                  }}
                                />
                              </div>
                            </div>
                          </div>

                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-bold text-xs text-white flex items-center gap-1.5 flex-wrap">
                                <span>{tpl.name}</span>
                                <span className="text-[10px] text-slate-400 font-normal">
                                  ({tpl.isLight ? 'فاتح' : 'داكن'} · {tpl.fontFamily})
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400 mt-0.5 truncate">{tpl.subtitle}</p>
                            </div>
                            {isSelected && (
                              <span className="w-5 h-5 rounded-full bg-cyan-500 text-white flex items-center justify-center shrink-0">
                                <Check className="w-3.5 h-3.5 stroke-[3]" />
                              </span>
                            )}
                          </div>
                        </button>

                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800/80 text-[11px]">
                          {onEditCustomTemplate && (
                            <button
                              type="button"
                              onClick={() => onEditCustomTemplate(tpl.id)}
                              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>تعديل في المصمم</span>
                            </button>
                          )}
                          {onDeleteCustomTemplate && (
                            <button
                              type="button"
                              onClick={() => onDeleteCustomTemplate(tpl.id)}
                              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-950/50 hover:bg-rose-900/50 text-rose-300 border border-rose-800/40 font-semibold cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>حذف</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              {customTemplates.length > 0 && (
                <div className="text-xs font-bold text-slate-300 pt-1">القوالب الجاهزة بالمنصة</div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {THEME_TEMPLATES.map((tpl) => {
                  const isSelected = currentTheme.templateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        onUpdateTheme({
                          templateId: tpl.id,
                          ...(tpl.recommendedColorPreset
                            ? { colorPreset: tpl.recommendedColorPreset }
                            : {}),
                          ...(tpl.recommendedFontFamily
                            ? { fontFamily: tpl.recommendedFontFamily }
                            : {}),
                          ...(tpl.recommendedRadiusMode
                            ? { radiusMode: tpl.recommendedRadiusMode }
                            : {})
                        });
                        setHasEditedTemplate(false);
                        notifySaved(`✓ تم تفعيل «${tpl.name}» لصفحة عملاء ${displaySiteName}`);
                      }}
                      className={`text-right p-3.5 rounded-xl border transition-all cursor-pointer space-y-3 ${
                        isSelected
                          ? 'bg-cyan-950/35 border-cyan-400 ring-1 ring-cyan-500/40'
                          : 'bg-slate-950/80 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      {/* Visual Mini-Mockup */}
                      <div
                        className="h-20 rounded-lg border p-2.5 flex gap-2 overflow-hidden relative"
                        style={{
                          backgroundColor: tpl.previewBg,
                          borderColor: tpl.previewBorder
                        }}
                      >
                        {tpl.previewBrandBadge && (
                          <span
                            className="absolute left-2 top-2 text-[9px] font-bold text-white px-1.5 py-0.5 rounded-full"
                            style={{
                              backgroundColor:
                                tpl.recommendedColorPreset === 'e_and_red' ? '#e00800' : resolvedTokens.accentPrimary
                            }}
                          >
                            {tpl.previewBrandBadge}
                          </span>
                        )}
                        <div
                          className="w-10 rounded border shrink-0"
                          style={{
                            backgroundColor: tpl.previewSidebarBg,
                            borderColor: tpl.previewBorder
                          }}
                        />
                        <div className="flex-1 space-y-1.5">
                          <div
                            className="h-3 w-2/3 rounded"
                            style={{
                              backgroundColor:
                                tpl.recommendedColorPreset === 'e_and_red'
                                  ? '#e00800'
                                  : resolvedTokens.accentPrimary
                            }}
                          />
                          <div className="grid grid-cols-2 gap-1.5">
                            <div
                              className="h-8 rounded border"
                              style={{
                                backgroundColor: tpl.previewCard,
                                borderColor: tpl.previewBorder
                              }}
                            />
                            <div
                              className="h-8 rounded border"
                              style={{
                                backgroundColor: tpl.previewCard,
                                borderColor: tpl.previewBorder
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-xs text-white flex items-center gap-1.5">
                            <span>{tpl.name}</span>
                            <span className="text-[10px] text-slate-400 font-normal">
                              ({tpl.isLight ? 'فاتح' : 'داكن'})
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">{tpl.subtitle}</p>
                        </div>
                        {isSelected && (
                          <span className="w-5 h-5 rounded-full bg-cyan-500 text-white flex items-center justify-center shrink-0">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2. لوحة الألوان (Color Palette + Custom Color) */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Palette className="w-4 h-4 text-cyan-400" />
                <span>2. ألوان صفحة العملاء وأزرار الحجز (Accent & Custom Color)</span>
              </h3>
              <span className="text-[11px] text-slate-400">ينعكس مباشرة على بطاقات وأزرار عملائك</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {THEME_COLOR_PRESETS.map((preset) => {
                const isSelected = currentTheme.colorPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onUpdateTheme({ colorPreset: preset.id });
                      setHasEditedTemplate(true);
                      notifySaved(`✓ تم تطبيق اللون «${preset.name}» لعملاء ${displaySiteName}`);
                    }}
                    className={`p-3 rounded-xl border text-right transition-all cursor-pointer flex flex-col gap-2 ${
                      isSelected
                        ? 'bg-cyan-950/35 border-cyan-500 ring-1 ring-cyan-500/40'
                        : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="w-7 h-7 rounded-lg shadow-inner"
                        style={{ backgroundColor: preset.primaryHex }}
                      />
                      {isSelected && <Check className="w-4 h-4 text-cyan-400" />}
                    </div>
                    <span className="text-xs font-bold text-slate-100">{preset.name}</span>
                  </button>
                );
              })}

              {/* Custom Hex Color Option */}
              <div
                onClick={() => {
                  onUpdateTheme({
                    colorPreset: 'custom',
                    customPrimaryHex: customHexValue
                  });
                  setHasEditedTemplate(true);
                }}
                className={`p-3 rounded-xl border text-right transition-all cursor-pointer flex flex-col gap-2 ${
                  currentTheme.colorPreset === 'custom'
                    ? 'bg-cyan-950/35 border-cyan-500 ring-1 ring-cyan-500/40'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <label className="relative cursor-pointer" title="اختر لوناً مخصصاً">
                    <input
                      type="color"
                      value={customHexValue}
                      onChange={(e) => {
                        onUpdateTheme({
                          colorPreset: 'custom',
                          customPrimaryHex: e.target.value
                        });
                        setHasEditedTemplate(true);
                        notifySaved(`✓ تم تطبيق اللون المخصص (${e.target.value}) لموقعك`);
                      }}
                      className="w-7 h-7 rounded-lg border-0 bg-transparent cursor-pointer p-0"
                    />
                  </label>
                  <Pipette className="w-3.5 h-3.5 text-slate-300" />
                </div>
                <span className="text-xs font-bold text-slate-100">لون مخصص</span>
              </div>
            </div>

            {currentTheme.colorPreset === 'custom' && (
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center gap-3 text-xs">
                <span className="text-slate-300 font-semibold">كود اللون الأساسي المخصص:</span>
                <input
                  type="text"
                  dir="ltr"
                  value={customHexValue}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (/^#[0-9a-fA-F]{0,6}$/.test(val)) {
                      onUpdateTheme({ colorPreset: 'custom', customPrimaryHex: val });
                      setHasEditedTemplate(true);
                    }
                  }}
                  className="w-28 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 font-mono text-white text-left"
                />
                <span className="text-[11px] text-slate-400">
                  يُطبّق هذا اللون على جميع الأزرار والشعارات وبطاقات الأنشطة لعملاء موقعك.
                </span>
              </div>
            )}
          </div>

          {/* 3. الخطوط والمقاسات (Fonts & Scale) */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Type className="w-4 h-4 text-cyan-400" />
                <span>3. الخطوط العربية وحجم النصوص (Typography)</span>
              </h3>
              <span className="text-[11px] text-slate-400">تطبيق فوري على صفحة العملاء</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {THEME_FONTS.map((font) => {
                const isSelected = currentTheme.fontFamily === font.id;
                return (
                  <button
                    key={font.id}
                    type="button"
                    onClick={() => {
                      onUpdateTheme({ fontFamily: font.id });
                      setHasEditedTemplate(true);
                      notifySaved(`✓ تم تغيير الخط إلى «${font.name}»`);
                    }}
                    style={{ fontFamily: `'${font.id}', sans-serif` }}
                    className={`p-3.5 rounded-xl border text-right transition-all cursor-pointer flex items-start justify-between gap-2 ${
                      isSelected
                        ? 'bg-cyan-950/35 border-cyan-400 ring-1 ring-cyan-500/40'
                        : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-bold text-white">{font.name}</div>
                      <div className="text-xs text-cyan-300 mt-1">{font.sample}</div>
                      <p className="text-[10px] text-slate-400 mt-1">{font.description}</p>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-cyan-400 shrink-0 mt-1" />}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
              <div>
                <span className="text-xs font-bold text-slate-300 block mb-2">حجم الخط العام:</span>
                <div className="grid grid-cols-3 gap-2">
                  {FONT_SCALE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onUpdateTheme({ fontScale: opt.id });
                        setHasEditedTemplate(true);
                        notifySaved(`✓ تم ضبط حجم الخط: ${opt.label}`);
                      }}
                      className={`p-2 rounded-lg border text-center text-[11px] font-bold transition-colors cursor-pointer ${
                        currentTheme.fontScale === opt.id
                          ? 'bg-cyan-600 text-white border-cyan-400'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                      title={opt.desc}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-xs font-bold text-slate-300 block mb-2">استدارة البطاقات والأزرار:</span>
                <div className="grid grid-cols-3 gap-2">
                  {RADIUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onUpdateTheme({ radiusMode: opt.id });
                        setHasEditedTemplate(true);
                        notifySaved(`✓ تم تعديل شكل الزوايا: ${opt.label}`);
                      }}
                      className={`p-2 rounded-lg border text-center text-[11px] font-bold transition-colors cursor-pointer ${
                        currentTheme.radiusMode === opt.id
                          ? 'bg-cyan-600 text-white border-cyan-400'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Live Customer Page Preview Column */}
        <div className="xl:col-span-4 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 sticky top-20">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span>معاينة حية لصفحة عملاء {currentUser.name}</span>
              </h3>
            </div>

            <div
              className="p-4 border transition-all space-y-3 overflow-hidden"
              style={{
                backgroundColor: resolvedTokens.canvasBg,
                borderColor: resolvedTokens.borderColor,
                borderWidth: resolvedTokens.borderWidth,
                fontFamily: `'${currentTheme.fontFamily}', sans-serif`,
                borderRadius:
                  currentTheme.radiusMode === 'sharp'
                    ? '6px'
                    : currentTheme.radiusMode === 'rounded'
                    ? '20px'
                    : '14px',
                color: resolvedTokens.textPrimary
              }}
            >
              {/* Branded Header in Preview */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="w-8 h-8 rounded-lg border flex items-center justify-center overflow-hidden shrink-0 bg-white/95"
                    style={{
                      borderColor: resolvedTokens.accentBorder,
                      color: resolvedTokens.accentPrimary
                    }}
                  >
                    {siteSettings?.logoUrl ? (
                      <img
                        src={siteSettings.logoUrl}
                        alt={displaySiteName}
                        className="w-full h-full object-contain p-0.5"
                      />
                    ) : (
                      <span className="text-[10px] font-bold">{currentUser.avatarInitials}</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{displaySiteName}</div>
                    <div
                      className="text-[9px] font-mono truncate opacity-75"
                      style={{ color: resolvedTokens.textSecondary }}
                      dir="ltr"
                    >
                      {displayDomain}
                    </div>
                  </div>
                </div>
                <span
                  className="text-[10px] font-bold px-2 py-0.5 rounded shrink-0"
                  style={{
                    backgroundColor: resolvedTokens.accentSoft,
                    color: resolvedTokens.accentText,
                    border: `1px solid ${resolvedTokens.accentBorder}`
                  }}
                >
                  {resolvedTokens.isCustomTemplate ? 'مخصص' : 'مفعّل'}
                </span>
              </div>

              {siteSettings?.coverImageUrl && (
                <div className="h-16 rounded-lg overflow-hidden border" style={{ borderColor: resolvedTokens.borderColor }}>
                  <img
                    src={siteSettings.coverImageUrl}
                    alt={displaySiteName}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div
                className="p-3 border space-y-2"
                style={{
                  backgroundColor: resolvedTokens.cardBg,
                  borderColor: resolvedTokens.borderColor,
                  borderWidth: resolvedTokens.borderWidth,
                  borderRadius:
                    currentTheme.radiusMode === 'sharp'
                      ? '4px'
                      : currentTheme.radiusMode === 'rounded'
                      ? '16px'
                      : '12px'
                }}
              >
                <div className="text-sm font-bold">رحلة يخت خاص VIP · جزيرة الجفتون</div>
                <p
                  className="text-[11px]"
                  style={{ color: resolvedTokens.textSecondary }}
                >
                  تُعرض لعملاء موقعك بهذا القالب واللون والخط ({currentTheme.fontFamily}).
                </p>
                <div className="flex items-center justify-between pt-2">
                  <span className="font-mono text-xs font-bold">1,850 ج.م · €55</span>
                  <span
                    className="px-3 py-1 text-[11px] font-bold"
                    style={{
                      backgroundColor: resolvedTokens.accentPrimary,
                      color: resolvedTokens.buttonTextHex,
                      borderRadius:
                        currentTheme.radiusMode === 'sharp'
                          ? '4px'
                          : currentTheme.radiusMode === 'rounded'
                          ? '999px'
                          : '8px'
                    }}
                  >
                    حجز وتأكيد
                  </span>
                </div>
              </div>

              <div
                className="text-[10px] flex flex-wrap items-center justify-between gap-2 pt-1"
                style={{ color: resolvedTokens.textSecondary }}
              >
                <span>القالب: {resolvedTokens.name}</span>
                <span>الخط: {currentTheme.fontFamily}</span>
              </div>
            </div>

            {showSaveAsButton && (
              <div className="bg-emerald-950/30 border border-emerald-500/40 rounded-xl p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2 text-xs">
                  <span className="font-bold text-emerald-300">
                    تم تعديل القالب الحالي ({resolvedTokens.name})
                  </span>
                  <Copy className="w-4 h-4 text-emerald-400 shrink-0" />
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  احفظ التعديلات الحالية (الألوان والخطوط والزوايا) كقالب مستقل جديد ضمن قائمة القوالب.
                </p>
                <button
                  type="button"
                  onClick={openSaveAsModal}
                  className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>حفظ القالب باسم</span>
                </button>
              </div>
            )}

            {currentTheme.updatedAt && (
              <div className="text-[11px] text-slate-400 bg-slate-950/70 border border-slate-800 rounded-xl p-3">
                آخر حفظ لتصميم هذا الموقع:{' '}
                <strong className="text-cyan-300 font-mono">{currentTheme.updatedAt}</strong>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal: حفظ القالب باسم (إنشاء قالب جديد بالتعديلات) */}
      {saveAsModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          dir="rtl"
        >
          <form
            onSubmit={handleConfirmSaveAs}
            className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Save className="w-4 h-4 text-emerald-400" />
                  <span>حفظ القالب باسم (قالب جديد)</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-1">
                  سيتم حفظ التعديلات الحالية في قالب جديد مستقل وإضافته إلى قائمة القوالب دون تغيير القالب الأصلي.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSaveAsModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {saveAsError && (
              <div className="bg-rose-950/70 border border-rose-500/50 text-rose-200 rounded-xl px-3 py-2 text-xs font-semibold">
                {saveAsError}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  اسم القالب الجديد *
                </label>
                <input
                  type="text"
                  autoFocus
                  value={saveAsName}
                  onChange={(e) => {
                    setSaveAsName(e.target.value);
                    if (saveAsError) setSaveAsError('');
                  }}
                  placeholder="مثال: قالب البحر الأحمر الملكي"
                  className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  وصف القالب (اختياري)
                </label>
                <input
                  type="text"
                  value={saveAsSubtitle}
                  onChange={(e) => setSaveAsSubtitle(e.target.value)}
                  placeholder="وصف مختصر يظهر في قائمة القوالب"
                  className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                />
              </div>

              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-2">
                  <span
                    className="w-5 h-5 rounded border border-slate-600"
                    style={{ backgroundColor: resolvedTokens.canvasBg }}
                    title="خلفية الصفحة"
                  />
                  <span
                    className="w-5 h-5 rounded border border-slate-600"
                    style={{ backgroundColor: resolvedTokens.cardBg }}
                    title="خلفية البطاقة"
                  />
                  <span
                    className="w-5 h-5 rounded border border-slate-600"
                    style={{ backgroundColor: resolvedTokens.accentPrimary }}
                    title="اللون الأساسي"
                  />
                </div>
                <span className="text-slate-300 font-semibold">
                  {resolvedTokens.isLight ? 'فاتح' : 'داكن'} · {currentTheme.fontFamily}
                </span>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={saveAsApplyImmediately}
                  onChange={(e) => setSaveAsApplyImmediately(e.target.checked)}
                  className="rounded border-slate-600 bg-slate-950 text-cyan-500 focus:ring-cyan-500"
                />
                <span>تفعيل القالب الجديد فوراً على موقع العملاء بعد الحفظ</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setSaveAsModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>حفظ القالب باسم</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
