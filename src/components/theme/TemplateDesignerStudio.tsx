import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  Layers,
  Layout,
  Monitor,
  Moon,
  Palette,
  PlusCircle,
  Save,
  Sparkles,
  Square,
  Store,
  Sun,
  Trash2,
  Type,
  X
} from 'lucide-react';
import type { AppUser } from '../../types/auth';
import {
  createDefaultCustomTemplateDraft,
  CustomThemeTemplate,
  OwnerThemeSettings,
  SubscriberSiteSettings,
  THEME_FONTS,
  ThemeFontScale,
  ThemeRadiusMode
} from '../../types/theme';

interface TemplateDesignerStudioProps {
  currentUser: AppUser;
  currentTheme: OwnerThemeSettings;
  siteSettings?: SubscriberSiteSettings;
  customTemplates: CustomThemeTemplate[];
  editingTemplateId?: string | null;
  onClearEditingTemplate?: () => void;
  onSaveCustomTemplate: (
    draft: Omit<CustomThemeTemplate, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
    applyImmediately?: boolean
  ) => CustomThemeTemplate;
  onDeleteCustomTemplate: (templateId: string) => void;
  onNavigateToThemeSelector: () => void;
  onPreviewStorefront?: () => void;
}

type DraftState = Omit<CustomThemeTemplate, 'id' | 'createdAt' | 'updatedAt'> & { id?: string };

const FONT_SCALE_OPTIONS: Array<{ id: ThemeFontScale; label: string; pxSample: string }> = [
  { id: 'compact', label: 'مكثف (Compact)', pxSample: '14.5px' },
  { id: 'standard', label: 'قياسي متوازن', pxSample: '16px' },
  { id: 'comfortable', label: 'مريح كبير', pxSample: '17.5px' }
];

const RADIUS_OPTIONS: Array<{ id: ThemeRadiusMode; label: string; previewPx: string }> = [
  { id: 'sharp', label: 'زوايا حادة', previewPx: '6px' },
  { id: 'balanced', label: 'زوايا متوازنة', previewPx: '12px' },
  { id: 'rounded', label: 'زوايا دائرية ناعمة', previewPx: '20px' }
];

function computeRelativeLuminance(hex: string): number {
  const clean = (hex || '').trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return 0.5;
  const toLinear = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const r = toLinear(parseInt(clean.slice(0, 2), 16));
  const g = toLinear(parseInt(clean.slice(2, 4), 16));
  const b = toLinear(parseInt(clean.slice(4, 6), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function getContrastRatio(hexA: string, hexB: string): number {
  const l1 = computeRelativeLuminance(hexA);
  const l2 = computeRelativeLuminance(hexB);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

interface ColorTokenInputProps {
  label: string;
  hint: string;
  value: string;
  onChange: (nextHex: string) => void;
}

const ColorTokenInput: React.FC<ColorTokenInputProps> = ({ label, hint, value, onChange }) => {
  const safeHex = /^#[0-9a-fA-F]{6}$/.test((value || '').trim()) ? value.trim() : '#ffffff';
  return (
    <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-white">{label}</span>
        <span className="text-[10px] text-slate-400">{hint}</span>
      </div>
      <div className="flex items-center gap-2.5">
        <input
          type="color"
          value={safeHex}
          onChange={(e) => onChange(e.target.value)}
          className="w-9 h-9 rounded-lg border border-slate-700 bg-transparent cursor-pointer p-0 shrink-0"
          aria-label={label}
        />
        <input
          type="text"
          dir="ltr"
          value={value}
          onChange={(e) => {
            const val = e.target.value;
            if (/^#[0-9a-fA-F]{0,6}$/.test(val)) {
              onChange(val);
            }
          }}
          className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white text-left"
        />
      </div>
    </div>
  );
};

export const TemplateDesignerStudio: React.FC<TemplateDesignerStudioProps> = ({
  currentUser,
  currentTheme,
  siteSettings,
  customTemplates,
  editingTemplateId,
  onClearEditingTemplate,
  onSaveCustomTemplate,
  onDeleteCustomTemplate,
  onNavigateToThemeSelector,
  onPreviewStorefront
}) => {
  const [draft, setDraft] = useState<DraftState>(() =>
    createDefaultCustomTemplateDraft(currentUser.id, currentUser.name, 'light')
  );
  const [previewSurface, setPreviewSurface] = useState<'customer' | 'subscriber'>('customer');
  const [savedBanner, setSavedBanner] = useState('');
  const [validationError, setValidationError] = useState('');
  const [saveAsModalOpen, setSaveAsModalOpen] = useState(false);
  const [saveAsName, setSaveAsName] = useState('');
  const [saveAsApplyImmediately, setSaveAsApplyImmediately] = useState(true);
  const [saveAsError, setSaveAsError] = useState('');

  useEffect(() => {
    if (!editingTemplateId) return;
    const match = customTemplates.find((t) => t.id === editingTemplateId);
    if (match) {
      setDraft({ ...match });
      setValidationError('');
    }
  }, [editingTemplateId, customTemplates]);

  const notifySaved = (msg: string) => {
    setSavedBanner(msg);
    setTimeout(() => setSavedBanner(''), 3400);
  };

  const handleLoadStarter = (mode: 'light' | 'dark') => {
    const starter = createDefaultCustomTemplateDraft(currentUser.id, currentUser.name, mode);
    setDraft((prev) => ({
      ...starter,
      id: prev.id,
      name: prev.id ? prev.name : starter.name
    }));
    setValidationError('');
  };

  const handleResetToNew = () => {
    onClearEditingTemplate?.();
    setDraft(createDefaultCustomTemplateDraft(currentUser.id, currentUser.name, 'light'));
    setValidationError('');
  };

  const validateHexFields = (): string | null => {
    const hexFields: Array<[string, string]> = [
      ['خلفية الصفحة', draft.canvasBg],
      ['خلفية البطاقات', draft.cardBg],
      ['خلفية العناصر الفرعية', draft.subSurfaceBg],
      ['خلفية الشريط الجانبي', draft.sidebarHeaderBg],
      ['لون الحدود', draft.borderColor],
      ['لون النص الرئيسي', draft.textPrimary],
      ['لون النص الثانوي', draft.textSecondary],
      ['اللون الأساسي', draft.primaryHex],
      ['لون التفاعل', draft.hoverHex],
      ['لون نص الزر', draft.buttonTextHex]
    ];
    for (const [label, val] of hexFields) {
      if (!/^#[0-9a-fA-F]{6}$/.test((val || '').trim())) {
        return `كود اللون غير مكتمل في حقل «${label}» (يجب أن يكون 6 خانات مثل #ffffff).`;
      }
    }
    return null;
  };

  const handleSave = (applyImmediately: boolean) => {
    if (!draft.name.trim()) {
      setValidationError('يرجى إدخال اسم واضح للقالب قبل الحفظ.');
      return;
    }
    const hexErr = validateHexFields();
    if (hexErr) {
      setValidationError(hexErr);
      return;
    }

    setValidationError('');
    const saved = onSaveCustomTemplate(
      {
        ...draft,
        ownerId: currentUser.id,
        name: draft.name.trim(),
        subtitle: draft.subtitle.trim() || 'قالب مصمم خصيصاً لصفحة عملاء المشترك',
        createdByName: currentUser.name
      },
      applyImmediately
    );
    setDraft({ ...saved });
    notifySaved(
      applyImmediately
        ? `✓ تم حفظ القالب «${saved.name}» وإضافته لقائمة القوالب وتفعيله فوراً على موقعك`
        : `✓ تم حفظ القالب «${saved.name}» وإضافته لقائمة القوالب الجاهزة للاختيار`
    );
  };

  const openSaveAsModal = () => {
    const hexErr = validateHexFields();
    if (hexErr) {
      setValidationError(hexErr);
      return;
    }
    setValidationError('');
    setSaveAsName(`${(draft.name || 'قالب جديد').trim()} (نسخة جديدة)`);
    setSaveAsApplyImmediately(true);
    setSaveAsError('');
    setSaveAsModalOpen(true);
  };

  const handleConfirmSaveAs = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = saveAsName.trim();
    if (!trimmedName) {
      setSaveAsError('يرجى إدخال اسم القالب الجديد قبل الحفظ.');
      return;
    }
    const { id: _ignoreId, ...restDraft } = draft;
    const saved = onSaveCustomTemplate(
      {
        ...restDraft,
        ownerId: currentUser.id,
        name: trimmedName,
        subtitle: draft.subtitle.trim() || 'قالب مصمم خصيصاً لصفحة عملاء المشترك',
        createdByName: currentUser.name
      },
      saveAsApplyImmediately
    );
    setDraft({ ...saved });
    setSaveAsModalOpen(false);
    setSaveAsError('');
    notifySaved(
      saveAsApplyImmediately
        ? `✓ تم حفظ القالب الجديد «${saved.name}» وإضافته لقائمة القوالب وتفعيله`
        : `✓ تم حفظ القالب الجديد «${saved.name}» في قائمة القوالب`
    );
  };

  const textCardContrast = useMemo(
    () => getContrastRatio(draft.textPrimary, draft.cardBg),
    [draft.textPrimary, draft.cardBg]
  );
  const btnContrast = useMemo(
    () => getContrastRatio(draft.buttonTextHex, draft.primaryHex),
    [draft.buttonTextHex, draft.primaryHex]
  );

  const previewRadiusCard =
    draft.radiusMode === 'sharp' ? '6px' : draft.radiusMode === 'rounded' ? '18px' : '12px';
  const previewRadiusBtn =
    draft.radiusMode === 'sharp' ? '5px' : draft.radiusMode === 'rounded' ? '999px' : '8px';

  const displaySiteName = siteSettings?.siteName || currentUser.companyName;
  const displayDomain = siteSettings?.domain || 'partner.sanosa.travel';

  return (
    <div className="space-y-6 text-right max-w-[1440px] mx-auto" dir="rtl">
      {/* Studio Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-cyan-400 font-semibold mb-1">
            <Sparkles className="w-4 h-4" />
            <span>إعدادات الموقع للمشترك · لوحة تصميم وإنشاء القوالب المستقلة</span>
          </div>
          <h2 className="text-lg md:text-xl font-bold text-white flex flex-wrap items-center gap-2.5">
            <span>{draft.id ? `تعديل القالب: ${draft.name}` : 'إضافة وتصميم قالب جديد'}</span>
            <span className="text-xs bg-cyan-950 text-cyan-300 border border-cyan-800/40 px-2.5 py-0.5 rounded-full font-semibold">
              معزول عن اختيار القالب
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            صمّم قالباً كاملاً من هنا (الخطوط، الحدود، الألوان، والخلفيات) وعند حفظه يظهر مباشرة ضمن قائمة القوالب في صفحة «القوالب والألوان والخطوط».
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedBanner && (
            <div className="bg-emerald-950/80 border border-emerald-500/50 text-emerald-200 px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>{savedBanner}</span>
            </div>
          )}

          {draft.id && (
            <button
              type="button"
              onClick={handleResetToNew}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5 text-emerald-400" />
              <span>تصميم قالب جديد</span>
            </button>
          )}

          <button
            type="button"
            onClick={onNavigateToThemeSelector}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <Layout className="w-3.5 h-3.5" />
            <span>قائمة القوالب والألوان ({customTemplates.length} مخصص)</span>
          </button>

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
        </div>
      </div>

      {validationError && (
        <div className="bg-rose-950/70 border border-rose-500/50 text-rose-200 rounded-xl px-4 py-3 text-xs font-semibold">
          {validationError}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left / Controls Column (8 cols) */}
        <div className="xl:col-span-7 space-y-5">
          {/* 1. هوية القالب ونمط الإضاءة */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-cyan-400" />
                <span>1. هوية القالب ونمط الإضاءة الأساسي</span>
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleLoadStarter('light')}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                    draft.isLight
                      ? 'bg-cyan-600/20 border-cyan-500/50 text-cyan-300'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span>تعبئة نموذج فاتح</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleLoadStarter('dark')}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                    !draft.isLight
                      ? 'bg-cyan-600/20 border-cyan-500/50 text-cyan-300'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5 text-cyan-400" />
                  <span>تعبئة نموذج داكن</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1.5">
                  اسم القالب *
                </label>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="مثال: قالب البحر الأحمر الحديث"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1.5">
                  طبيعة القالب (فاتح / داكن)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, isLight: true }))}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      draft.isLight
                        ? 'bg-cyan-600 text-white border-cyan-400'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    <span>قالب فاتح (Light)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, isLight: false }))}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      !draft.isLight
                        ? 'bg-cyan-600 text-white border-cyan-400'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    <span>قالب داكن (Dark)</span>
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1.5">
                وصف القالب (يظهر في بطاقة الاختيار)
              </label>
              <input
                type="text"
                value={draft.subtitle}
                onChange={(e) => setDraft((prev) => ({ ...prev, subtitle: e.target.value }))}
                placeholder="وصف مختصر لهوية وألوان القالب..."
                className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              />
            </div>
          </section>

          {/* 2. الخلفيات (Backgrounds) */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Monitor className="w-4 h-4 text-cyan-400" />
                <span>2. الخلفيات (Backgrounds)</span>
              </h3>
              <span className="text-[11px] text-slate-400">الصفحة، البطاقات، والأشرطة</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <ColorTokenInput
                label="خلفية الصفحة العامة (Canvas)"
                hint="المساحة الخلفية للموقع"
                value={draft.canvasBg}
                onChange={(canvasBg) => setDraft((prev) => ({ ...prev, canvasBg }))}
              />
              <ColorTokenInput
                label="خلفية البطاقات (Card Surface)"
                hint="بطاقات الأنشطة والحاويات"
                value={draft.cardBg}
                onChange={(cardBg) => setDraft((prev) => ({ ...prev, cardBg }))}
              />
              <ColorTokenInput
                label="خلفية العناصر الداخلية"
                hint="الحقول والملخصات والأقسام الفرعية"
                value={draft.subSurfaceBg}
                onChange={(subSurfaceBg) => setDraft((prev) => ({ ...prev, subSurfaceBg }))}
              />
              <ColorTokenInput
                label="خلفية الشريط الجانبي والهيدر"
                hint="القائمة الجانبية والشريط العلوي"
                value={draft.sidebarHeaderBg}
                onChange={(sidebarHeaderBg) => setDraft((prev) => ({ ...prev, sidebarHeaderBg }))}
              />
            </div>
          </section>

          {/* 3. الألوان والنصوص والأزرار (Colors) */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Palette className="w-4 h-4 text-cyan-400" />
                <span>3. الألوان والنصوص والأزرار (Colors)</span>
              </h3>
              <span className="text-[11px] text-slate-400">تباين متوازن بين النصوص والبطاقات</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <ColorTokenInput
                label="اللون الرئيسي (Primary Accent)"
                hint="الأزرار والروابط النشطة"
                value={draft.primaryHex}
                onChange={(primaryHex) => setDraft((prev) => ({ ...prev, primaryHex }))}
              />
              <ColorTokenInput
                label="لون التفاعل (Hover)"
                hint="عند تمرير المؤشر"
                value={draft.hoverHex}
                onChange={(hoverHex) => setDraft((prev) => ({ ...prev, hoverHex }))}
              />
              <ColorTokenInput
                label="لون نص الأزرار الرئيسية"
                hint="داخل زر الحجز والإجراءات"
                value={draft.buttonTextHex}
                onChange={(buttonTextHex) => setDraft((prev) => ({ ...prev, buttonTextHex }))}
              />
              <ColorTokenInput
                label="لون النص الأساسي"
                hint="العناوين الرئيسية"
                value={draft.textPrimary}
                onChange={(textPrimary) => setDraft((prev) => ({ ...prev, textPrimary }))}
              />
              <ColorTokenInput
                label="لون النص الثانوي"
                hint="الأوصاف والتفاصيل"
                value={draft.textSecondary}
                onChange={(textSecondary) => setDraft((prev) => ({ ...prev, textSecondary }))}
              />
            </div>
          </section>

          {/* 4. الحدود والزوايا (Borders & Radius) */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Square className="w-4 h-4 text-cyan-400" />
                <span>4. الحدود والزوايا (Borders & Radius)</span>
              </h3>
              <span className="text-[11px] text-slate-400">لون الحدود، السُمك، والاستدارة</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ColorTokenInput
                label="لون الحدود والفواصل"
                hint="إطار البطاقات والقوائم"
                value={draft.borderColor}
                onChange={(borderColor) => setDraft((prev) => ({ ...prev, borderColor }))}
              />

              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-2.5">
                <span className="text-xs font-bold text-white block">سُمك الحدود (Border Width)</span>
                <div className="grid grid-cols-2 gap-2">
                  {(['1px', '2px'] as const).map((bw) => (
                    <button
                      key={bw}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, borderWidth: bw }))}
                      className={`py-2 px-3 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                        draft.borderWidth === bw
                          ? 'bg-cyan-600 text-white border-cyan-400'
                          : 'bg-slate-900 border-slate-700 text-slate-300'
                      }`}
                    >
                      {bw === '1px' ? 'رفيع أنيق (1px)' : 'بارز واضح (2px)'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <span className="text-xs font-bold text-slate-300 block mb-2">
                استدارة زوايا البطاقات والأزرار:
              </span>
              <div className="grid grid-cols-3 gap-2.5">
                {RADIUS_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, radiusMode: opt.id }))}
                    className={`p-2.5 rounded-xl border text-center text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-2 ${
                      draft.radiusMode === opt.id
                        ? 'bg-cyan-600 text-white border-cyan-400'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <span
                      className="w-4 h-4 border-2 border-current inline-block shrink-0"
                      style={{ borderRadius: opt.previewPx === '20px' ? '9px' : opt.previewPx === '12px' ? '5px' : '2px' }}
                    />
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 5. الخطوط والمقاسات (Typography) */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Type className="w-4 h-4 text-cyan-400" />
                <span>5. الخطوط وحجم النصوص (Typography)</span>
              </h3>
              <span className="text-[11px] text-slate-400">يُحفظ كجزء من هوية القالب</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {THEME_FONTS.map((font) => {
                const isSelected = draft.fontFamily === font.id;
                return (
                  <button
                    key={font.id}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, fontFamily: font.id }))}
                    style={{ fontFamily: `'${font.id}', sans-serif` }}
                    className={`p-3 rounded-xl border text-right transition-all cursor-pointer flex items-start justify-between gap-2 ${
                      isSelected
                        ? 'bg-cyan-950/35 border-cyan-400 ring-1 ring-cyan-500/40'
                        : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold text-white">{font.name}</div>
                      <div className="text-[11px] text-cyan-300 mt-0.5">{font.sample}</div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />}
                  </button>
                );
              })}
            </div>

            <div>
              <span className="text-xs font-bold text-slate-300 block mb-2">حجم الخط الافتراضي للقالب:</span>
              <div className="grid grid-cols-3 gap-2.5">
                {FONT_SCALE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, fontScale: opt.id }))}
                    className={`p-2 rounded-xl border text-center text-xs font-bold transition-colors cursor-pointer ${
                      draft.fontScale === opt.id
                        ? 'bg-cyan-600 text-white border-cyan-400'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Save Footer Bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-400">
              عند الحفظ يضاف القالب إلى قائمة «القوالب والألوان والخطوط» لاختياره وقتما تشاء.
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleSave(false)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-bold transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4 text-cyan-400" />
                <span>{draft.id ? 'حفظ التعديلات في القائمة' : 'حفظ القالب في قائمة القوالب'}</span>
              </button>
              {draft.id && (
                <button
                  type="button"
                  onClick={openSaveAsModal}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer shadow"
                >
                  <Copy className="w-4 h-4" />
                  <span>حفظ القالب باسم</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleSave(true)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-colors cursor-pointer shadow"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>حفظ وتفعيل القالب فوراً</span>
              </button>
            </div>
          </div>

          {/* Saved Custom Templates Manager */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Store className="w-4 h-4 text-cyan-400" />
                <span>القوالب المصممة المحفوظة ({customTemplates.length})</span>
              </h3>
              <button
                type="button"
                onClick={onNavigateToThemeSelector}
                className="text-xs font-bold text-cyan-400 hover:text-cyan-300 cursor-pointer"
              >
                فتح شاشة اختيار القوالب ←
              </button>
            </div>

            {customTemplates.length === 0 ? (
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 text-center text-xs text-slate-400">
                لم تقم بحفظ أي قوالب مصممة بعد. اضبط العناصر أعلاه ثم اضغط «حفظ القالب في قائمة القوالب».
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {customTemplates.map((tpl) => {
                  const isActiveNow = currentTheme.templateId === tpl.id;
                  return (
                    <div
                      key={tpl.id}
                      className={`p-3.5 rounded-xl border space-y-3 ${
                        isActiveNow
                          ? 'bg-cyan-950/30 border-cyan-500/60'
                          : 'bg-slate-950/70 border-slate-800'
                      }`}
                    >
                      <div
                        className="h-14 rounded-lg border p-2 flex items-center justify-between gap-2"
                        style={{
                          backgroundColor: tpl.canvasBg,
                          borderColor: tpl.borderColor,
                          borderWidth: tpl.borderWidth
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-6 h-6 rounded border"
                            style={{ backgroundColor: tpl.sidebarHeaderBg, borderColor: tpl.borderColor }}
                          />
                          <span
                            className="px-2 py-0.5 rounded text-[10px] font-bold"
                            style={{
                              backgroundColor: tpl.cardBg,
                              color: tpl.textPrimary,
                              border: `1px solid ${tpl.borderColor}`
                            }}
                          >
                            {tpl.name}
                          </span>
                        </div>
                        <span
                          className="px-2 py-0.5 rounded text-[10px] font-bold"
                          style={{ backgroundColor: tpl.primaryHex, color: tpl.buttonTextHex }}
                        >
                          زر الحجز
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white flex items-center gap-1.5 flex-wrap">
                            <span className="truncate">{tpl.name}</span>
                            <span className="text-[10px] text-slate-400 font-normal">
                              ({tpl.isLight ? 'فاتح' : 'داكن'} · {tpl.fontFamily})
                            </span>
                            {isActiveNow && (
                              <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.2 rounded">
                                مفعّل الآن
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 truncate mt-0.5">{tpl.subtitle}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-800/80">
                        <button
                          type="button"
                          onClick={() => setDraft({ ...tpl })}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3 text-cyan-400" />
                          <span>تعديل</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const { id: _ignored, createdAt: _c, updatedAt: _u, ...rest } = tpl;
                            setDraft({
                              ...rest,
                              name: `${tpl.name} (نسخة)`
                            });
                          }}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold cursor-pointer"
                        >
                          <Copy className="w-3 h-3 text-amber-400" />
                          <span>استنساخ</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCustomTemplate(tpl.id)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-950/60 hover:bg-rose-900/60 text-rose-300 border border-rose-800/40 text-[11px] font-semibold cursor-pointer mr-auto"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>حذف</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right / Sticky Live Preview Column (5 cols) */}
        <div className="xl:col-span-5">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 sticky top-20">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Eye className="w-4 h-4 text-cyan-400" />
                <span>معاينة حية لتصميم القالب</span>
              </h3>
              <div className="inline-flex rounded-xl bg-slate-950 p-1 border border-slate-800 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setPreviewSurface('customer')}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                    previewSurface === 'customer'
                      ? 'bg-cyan-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  صفحة العميل
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewSurface('subscriber')}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                    previewSurface === 'subscriber'
                      ? 'bg-cyan-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  لوحة المشترك
                </button>
              </div>
            </div>

            {/* Simulated Full Shell Preview */}
            <div
              className="overflow-hidden transition-all shadow-lg"
              style={{
                backgroundColor: draft.canvasBg,
                border: `${draft.borderWidth} solid ${draft.borderColor}`,
                borderRadius: previewRadiusCard,
                fontFamily: `'${draft.fontFamily}', sans-serif`,
                color: draft.textPrimary
              }}
            >
              {/* Simulated Top Header */}
              <div
                className="px-3.5 py-2.5 flex items-center justify-between gap-2"
                style={{
                  backgroundColor: draft.sidebarHeaderBg,
                  borderBottom: `${draft.borderWidth} solid ${draft.borderColor}`
                }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-[10px] shrink-0"
                    style={{
                      backgroundColor: draft.primaryHex,
                      color: draft.buttonTextHex
                    }}
                  >
                    {currentUser.avatarInitials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">
                      {previewSurface === 'customer' ? displaySiteName : `لوحة ${currentUser.name}`}
                    </div>
                    <div
                      className="text-[9px] font-mono truncate"
                      style={{ color: draft.textSecondary }}
                      dir="ltr"
                    >
                      {previewSurface === 'customer' ? displayDomain : 'dashboard · live tokens'}
                    </div>
                  </div>
                </div>
                <span
                  className="text-[10px] font-bold px-2.5 py-1"
                  style={{
                    backgroundColor: draft.primaryHex,
                    color: draft.buttonTextHex,
                    borderRadius: previewRadiusBtn
                  }}
                >
                  {previewSurface === 'customer' ? 'حجوزاتي' : '+ نشاط جديد'}
                </span>
              </div>

              {/* Simulated Body with Sidebar + Content Cards */}
              <div className="p-3.5 grid grid-cols-12 gap-3">
                {/* Mini Sidebar */}
                <div
                  className="col-span-4 p-2 space-y-1.5"
                  style={{
                    backgroundColor: draft.sidebarHeaderBg,
                    border: `${draft.borderWidth} solid ${draft.borderColor}`,
                    borderRadius: previewRadiusCard
                  }}
                >
                  <div
                    className="px-2 py-1.5 text-[10px] font-bold"
                    style={{
                      backgroundColor: draft.subSurfaceBg,
                      color: draft.primaryHex,
                      borderRadius: previewRadiusBtn,
                      border: `1px solid ${draft.borderColor}`
                    }}
                  >
                    {previewSurface === 'customer' ? 'استكشاف الأنشطة' : 'لوحة التحكم'}
                  </div>
                  <div
                    className="px-2 py-1 text-[10px]"
                    style={{ color: draft.textSecondary }}
                  >
                    {previewSurface === 'customer' ? 'المجموعات' : 'إدارة الأنشطة'}
                  </div>
                  <div
                    className="px-2 py-1 text-[10px]"
                    style={{ color: draft.textSecondary }}
                  >
                    {previewSurface === 'customer' ? 'العروض' : 'إعدادات الموقع'}
                  </div>
                </div>

                {/* Mini Main Area */}
                <div className="col-span-8 space-y-2.5">
                  <div
                    className="p-3 space-y-2"
                    style={{
                      backgroundColor: draft.cardBg,
                      border: `${draft.borderWidth} solid ${draft.borderColor}`,
                      borderRadius: previewRadiusCard
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold truncate">
                        {previewSurface === 'customer'
                          ? 'رحلة يخت خاص · الجفتون'
                          : 'ملخص المبيعات والأنشطة'}
                      </span>
                      <span
                        className="text-[10px] font-mono font-bold px-2 py-0.5 rounded"
                        style={{
                          backgroundColor: draft.subSurfaceBg,
                          color: draft.primaryHex
                        }}
                      >
                        ★ 4.9
                      </span>
                    </div>
                    <p
                      className="text-[11px] leading-relaxed"
                      style={{ color: draft.textSecondary }}
                    >
                      هذا نص تجريبي لعرض وضوح الخط ({draft.fontFamily}) وتناسق الخلفية مع الحدود.
                    </p>
                    <div
                      className="p-2 rounded-lg flex items-center justify-between gap-2"
                      style={{
                        backgroundColor: draft.subSurfaceBg,
                        border: `1px solid ${draft.borderColor}`,
                        borderRadius: previewRadiusBtn
                      }}
                    >
                      <span className="text-[11px] font-mono font-bold">1,850 ج.م</span>
                      <span
                        className="px-3 py-1 text-[10px] font-bold"
                        style={{
                          backgroundColor: draft.primaryHex,
                          color: draft.buttonTextHex,
                          borderRadius: previewRadiusBtn
                        }}
                      >
                        {previewSurface === 'customer' ? 'احجز الآن' : 'حفظ ومتابعة'}
                      </span>
                    </div>
                  </div>

                  {/* Secondary Card Row */}
                  <div className="grid grid-cols-2 gap-2">
                    <div
                      className="p-2.5"
                      style={{
                        backgroundColor: draft.cardBg,
                        border: `${draft.borderWidth} solid ${draft.borderColor}`,
                        borderRadius: previewRadiusCard
                      }}
                    >
                      <div className="text-[10px]" style={{ color: draft.textSecondary }}>
                        الخط النشط
                      </div>
                      <div className="text-xs font-bold mt-0.5 truncate">{draft.fontFamily}</div>
                    </div>
                    <div
                      className="p-2.5"
                      style={{
                        backgroundColor: draft.cardBg,
                        border: `${draft.borderWidth} solid ${draft.borderColor}`,
                        borderRadius: previewRadiusCard
                      }}
                    >
                      <div className="text-[10px]" style={{ color: draft.textSecondary }}>
                        سُمك الحدود
                      </div>
                      <div className="text-xs font-bold font-mono mt-0.5">
                        {draft.borderWidth} · {draft.radiusMode}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Contrast Quality Readout */}
            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-2 text-xs">
              <div className="font-bold text-white flex items-center justify-between">
                <span>فحص تناسق وتباين الألوان التلقائي</span>
                <span className="text-[10px] font-mono text-cyan-300">WCAG Contrast</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">وضوح النص فوق البطاقات:</span>
                <span
                  className={`font-bold font-mono ${
                    textCardContrast >= 4.5 ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {textCardContrast.toFixed(1)}:1 {textCardContrast >= 4.5 ? '✓ ممتاز' : '⚠ تباين متوسط'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">وضوح نص الأزرار الرئيسية:</span>
                <span
                  className={`font-bold font-mono ${
                    btnContrast >= 4.2 ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {btnContrast.toFixed(1)}:1 {btnContrast >= 4.2 ? '✓ واضح' : '⚠ يحتاج تباين أعلى'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal: حفظ القالب باسم (قالب جديد من التعديلات الحالية) */}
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
                  <Copy className="w-4 h-4 text-emerald-400" />
                  <span>حفظ القالب باسم (إنشاء قالب جديد)</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-1">
                  سيتم حفظ التعديلات الحالية في قالب جديد مستقل داخل قائمة القوالب دون تعديل القالب الأصلي.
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
                  placeholder="أدخل اسم القالب الجديد..."
                  className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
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
