import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bot,
  Building2,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Image as ImageIcon,
  Layers,
  Lock,
  Mail,
  MapPin,
  Palette,
  Phone,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  UserCheck
} from 'lucide-react';
import type { AppUser } from '../../types/auth';
import {
  CustomThemeTemplate,
  OwnerThemeSettings,
  resolveTemplateDesignTokens,
  resolveThemeAccentPalette,
  StorefrontCollectionPreference,
  SubscriberSiteSettings
} from '../../types/theme';
import type { ActivityCollection } from '../activities/CollectionsManager';
import { DeviceFilePickerButton } from '../shared/DeviceFilePickerButton';

interface SubscriberSiteSettingsViewProps {
  currentUser: AppUser;
  siteSettings: SubscriberSiteSettings;
  currentTheme: OwnerThemeSettings;
  customTemplates?: CustomThemeTemplate[];
  activityCollections?: ActivityCollection[];
  onUpdateSiteSettings: (patch: Partial<SubscriberSiteSettings>) => void;
  onResetSiteSettings: () => void;
  onNavigateToThemeStudio?: () => void;
  onPreviewStorefront?: () => void;
}

export const SubscriberSiteSettingsView: React.FC<SubscriberSiteSettingsViewProps> = ({
  currentUser,
  siteSettings,
  currentTheme,
  customTemplates = [],
  activityCollections = [],
  onUpdateSiteSettings,
  onResetSiteSettings,
  onNavigateToThemeStudio,
  onPreviewStorefront
}) => {
  const [draft, setDraft] = useState<SubscriberSiteSettings>(siteSettings);
  const [savedBanner, setSavedBanner] = useState('');
  const [validationError, setValidationError] = useState('');
  const [copiedDomain, setCopiedDomain] = useState(false);

  useEffect(() => {
    setDraft(siteSettings);
    setValidationError('');
  }, [siteSettings]);

  const activeCollectionsList = activityCollections.filter((c) => c.status === 'active');
  const resolvedOrderedCollections = React.useMemo(() => {
    const prefs = draft.collectionPreferences || [];
    const prefMap = new Map<string, StorefrontCollectionPreference>(
      prefs.map((p) => [p.collectionId, p])
    );
    return [...activeCollectionsList]
      .sort((a, b) => {
        const pa = prefMap.get(a.id);
        const pb = prefMap.get(b.id);
        const oa = pa ? pa.order : Number.MAX_SAFE_INTEGER;
        const ob = pb ? pb.order : Number.MAX_SAFE_INTEGER;
        if (oa !== ob) return oa - ob;
        return 0;
      })
      .map((col, index) => {
        const pref = prefMap.get(col.id);
        return {
          collection: col,
          visible: pref ? pref.visible !== false : true,
          order: index
        };
      });
  }, [activeCollectionsList, draft.collectionPreferences]);

  const commitOrderedCollections = (
    nextList: Array<{ collection: ActivityCollection; visible: boolean }>
  ) => {
    const prefs: StorefrontCollectionPreference[] = nextList.map((entry, idx) => ({
      collectionId: entry.collection.id,
      visible: entry.visible,
      order: idx
    }));
    setDraft((prev) => ({ ...prev, collectionPreferences: prefs }));
  };

  const handleToggleCollectionVisible = (collectionId: string) => {
    const nextList = resolvedOrderedCollections.map((entry) =>
      entry.collection.id === collectionId
        ? { collection: entry.collection, visible: !entry.visible }
        : { collection: entry.collection, visible: entry.visible }
    );
    commitOrderedCollections(nextList);
  };

  const handleMoveCollection = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= resolvedOrderedCollections.length) return;
    const copy = [...resolvedOrderedCollections];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    commitOrderedCollections(
      copy.map((c) => ({ collection: c.collection, visible: c.visible }))
    );
  };

  const handleShowAllCollectionsResetOrder = () => {
    const prefs: StorefrontCollectionPreference[] = activeCollectionsList.map((col, idx) => ({
      collectionId: col.id,
      visible: true,
      order: idx
    }));
    setDraft((prev) => ({ ...prev, collectionPreferences: prefs }));
  };

  const notifySaved = (msg: string) => {
    setSavedBanner(msg);
    setTimeout(() => setSavedBanner(''), 3200);
  };

  const resolvedTokens = resolveTemplateDesignTokens(currentTheme, customTemplates);
  const accentMeta = resolveThemeAccentPalette(currentTheme, resolvedTokens.isLight);
  const activeTemplateMeta = {
    name: resolvedTokens.name,
    isLight: resolvedTokens.isLight,
    previewBg: resolvedTokens.canvasBg,
    previewCard: resolvedTokens.cardBg,
    previewBorder: resolvedTokens.borderColor,
    borderWidth: resolvedTokens.borderWidth,
    textPrimary: resolvedTokens.textPrimary,
    textSecondary: resolvedTokens.textSecondary
  };
  const activeColorMeta = {
    name: accentMeta.name,
    primaryHex: resolvedTokens.accentPrimary,
    hoverHex: resolvedTokens.accentHover,
    softHex: resolvedTokens.accentSoft,
    borderHex: resolvedTokens.accentBorder,
    textHex: resolvedTokens.accentText,
    buttonTextHex: resolvedTokens.buttonTextHex
  };

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.siteName.trim()) {
      setValidationError('يرجى إدخال اسم الموقع الخاص بالمشترك.');
      return;
    }
    if (!draft.domain.trim()) {
      setValidationError('يرجى إدخال الدومين أو النطاق الفرعي الخاص بالموقع.');
      return;
    }
    setValidationError('');
    onUpdateSiteSettings({
      ...draft,
      siteName: draft.siteName.trim(),
      siteTagline: draft.siteTagline.trim(),
      domain: draft.domain.trim().replace(/^https?:\/\//i, ''),
      logoUrl: draft.logoUrl.trim(),
      coverImageUrl: draft.coverImageUrl.trim(),
      contactPhone: draft.contactPhone.trim(),
      contactWhatsapp: draft.contactWhatsapp.trim(),
      contactEmail: draft.contactEmail.trim(),
      city: draft.city.trim(),
      address: draft.address.trim(),
      sitePolicy: draft.sitePolicy.trim(),
      cancellationPolicySummary: draft.cancellationPolicySummary.trim(),
      privacyPolicySummary: draft.privacyPolicySummary.trim(),
      aiAssistant: {
        mode: draft.aiAssistant?.mode || 'advisory_and_booking',
        assistantName: (draft.aiAssistant?.assistantName || '').trim() || 'مساعد الحجز الذكي',
        welcomeMessage: (draft.aiAssistant?.welcomeMessage || '').trim(),
        customInstructions: (draft.aiAssistant?.customInstructions || '').trim()
      },
      collectionPreferences: resolvedOrderedCollections.map((entry, idx) => ({
        collectionId: entry.collection.id,
        visible: entry.visible,
        order: idx
      }))
    });
    notifySaved(
      `✓ تم حفظ البيانات الأساسية وترتيب المجموعات وإعدادات المساعد الذكي لموقع «${draft.siteName.trim()}»`
    );
  };

  const handleCopyDomain = () => {
    const clean = draft.domain.trim().replace(/^https?:\/\//i, '');
    if (!clean) return;
    navigator.clipboard?.writeText(`https://${clean}`).catch(() => {});
    setCopiedDomain(true);
    setTimeout(() => setCopiedDomain(false), 1800);
  };

  return (
    <div className="space-y-6 text-right max-w-[1380px] mx-auto" dir="rtl">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-cyan-400 font-semibold mb-1">
            <Globe className="w-4 h-4" />
            <span>إعدادات الموقع للمشترك · الهوية والبيانات الأساسية</span>
          </div>
          <h2 className="text-lg md:text-xl font-bold text-white flex flex-wrap items-center gap-2.5">
            <span>البيانات الأساسية لموقع المشترك</span>
            <span className="inline-flex items-center gap-1.5 text-xs bg-cyan-950 text-cyan-300 border border-cyan-800/50 px-3 py-0.5 rounded-full">
              <UserCheck className="w-3.5 h-3.5" />
              <span>حساب: {currentUser.name}</span>
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            حدّد اللوجو، صورة غلاف الموقع، اسم الموقع، الدومين الخاص بك، بيانات التواصل، وسياسة الموقع — لتظهر مباشرة لكل عميل يسجل أو يتصفح صفحتك.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedBanner && (
            <div className="bg-emerald-950/80 border border-emerald-500/50 text-emerald-200 px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>{savedBanner}</span>
            </div>
          )}

          {onNavigateToThemeStudio && (
            <button
              type="button"
              onClick={onNavigateToThemeStudio}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>القوالب والألوان والخطوط</span>
            </button>
          )}

          {onPreviewStorefront && (
            <button
              type="button"
              onClick={onPreviewStorefront}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>معاينة صفحة العميل</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onResetSiteSettings();
              notifySaved(`✓ تم استعادة البيانات الافتراضية لموقع ${currentUser.name}`);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
            <span>استعادة الافتراضي</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSaveSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Form Inputs Column */}
        <div className="xl:col-span-8 space-y-6">
          {validationError && (
            <div className="bg-rose-500/10 border border-rose-500/40 rounded-xl p-3 text-xs text-rose-300 font-semibold">
              {validationError}
            </div>
          )}

          {/* 1. اسم الموقع والدومين */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Building2 className="w-4 h-4 text-cyan-400" />
                <span>1. اسم الموقع والدومين الخاص بالمشترك</span>
              </h3>
              <span className="text-[11px] text-slate-400">يظهر في أعلى الصفحة ورابط العميل</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">
                  اسم الموقع التجاري (Site Name) *
                </label>
                <input
                  type="text"
                  required
                  value={draft.siteName}
                  onChange={(e) => setDraft((prev) => ({ ...prev, siteName: e.target.value }))}
                  placeholder="مثال: الشناوي مارين للرحلات البحرية"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">
                  الدومين الخاص بالمشترك (Domain / URL) *
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      required
                      dir="ltr"
                      value={draft.domain}
                      onChange={(e) => setDraft((prev) => ({ ...prev, domain: e.target.value }))}
                      placeholder="partner.sanosa.travel"
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-cyan-300 font-mono text-left focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyDomain}
                    title="نسخ رابط الموقع"
                    className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{copiedDomain ? 'نُسخ' : 'نسخ'}</span>
                  </button>
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  يمكنك استخدام نطاق فرعي على المنصة أو الدومين المستقل الخاص بشركتك (مثال: tours.mybrand.com).
                </p>
              </div>
            </div>

            <div className="text-xs">
              <label className="block text-slate-300 font-semibold mb-1.5">
                الوصف التعريفي المختصر للموقع (Site Tagline)
              </label>
              <input
                type="text"
                value={draft.siteTagline}
                onChange={(e) => setDraft((prev) => ({ ...prev, siteTagline: e.target.value }))}
                placeholder="جملة تعريفية تظهر للعميل تحت اسم موقعك في الواجهة الرئيسية"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          {/* 2. اللوجو وصورة الموقع */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-cyan-400" />
                <span>2. لوجو المشترك وصورة واجهة الموقع</span>
              </h3>
              <span className="text-[11px] text-slate-400">رفع مباشر من الجهاز أو عبر رابط صورة</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
              {/* Logo Picker */}
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">لوجو الموقع (Logo)</span>
                  <span className="text-[10px] text-slate-400">مربع أو دائري</span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center overflow-hidden shrink-0">
                    {draft.logoUrl ? (
                      <img
                        src={draft.logoUrl}
                        alt={draft.siteName || 'Logo'}
                        className="w-full h-full object-contain p-1"
                      />
                    ) : (
                      <span className="text-sm font-bold text-cyan-400">
                        {currentUser.avatarInitials}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 space-y-2 min-w-0">
                    <DeviceFilePickerButton
                      label="رفع لوجو من الجهاز"
                      changeLabel="تغيير اللوجو"
                      accept="image/*"
                      fileName={draft.logoFileName}
                      previewUrl={draft.logoUrl}
                      showImagePreview={false}
                      onFileSelected={(file) =>
                        setDraft((prev) => ({
                          ...prev,
                          logoUrl: file.dataUrl,
                          logoFileName: file.fileName
                        }))
                      }
                      onClear={() =>
                        setDraft((prev) => ({ ...prev, logoUrl: '', logoFileName: '' }))
                      }
                    />
                  </div>
                </div>

                <input
                  type="url"
                  dir="ltr"
                  value={draft.logoUrl.startsWith('data:') ? '' : draft.logoUrl}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      logoUrl: e.target.value,
                      logoFileName: e.target.value ? 'رابط خارجي' : ''
                    }))
                  }
                  placeholder="أو الصق رابط صورة اللوجو (https://...)"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-[11px] text-slate-200 text-left focus:outline-none focus:border-cyan-500"
                />
              </div>

              {/* Cover Image Picker */}
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">صورة واجهة الموقع (Cover Banner)</span>
                  <span className="text-[10px] text-slate-400">عرض عريض بالواجهة</span>
                </div>

                <div className="h-24 rounded-xl bg-slate-900 border border-slate-700 overflow-hidden flex items-center justify-center relative">
                  {draft.coverImageUrl ? (
                    <img
                      src={draft.coverImageUrl}
                      alt="غلاف الموقع"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-[11px] text-slate-500 flex flex-col items-center gap-1">
                      <ImageIcon className="w-5 h-5 text-slate-600" />
                      <span>لم يتم اختيار صورة غلاف بعد</span>
                    </div>
                  )}
                </div>

                <DeviceFilePickerButton
                  label="رفع صورة للموقع من الجهاز"
                  changeLabel="تغيير صورة الموقع"
                  accept="image/*"
                  fileName={draft.coverImageFileName}
                  previewUrl={draft.coverImageUrl}
                  showImagePreview={false}
                  onFileSelected={(file) =>
                    setDraft((prev) => ({
                      ...prev,
                      coverImageUrl: file.dataUrl,
                      coverImageFileName: file.fileName
                    }))
                  }
                  onClear={() =>
                    setDraft((prev) => ({
                      ...prev,
                      coverImageUrl: '',
                      coverImageFileName: ''
                    }))
                  }
                />

                <input
                  type="url"
                  dir="ltr"
                  value={draft.coverImageUrl.startsWith('data:') ? '' : draft.coverImageUrl}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      coverImageUrl: e.target.value,
                      coverImageFileName: e.target.value ? 'رابط خارجي' : ''
                    }))
                  }
                  placeholder="أو الصق رابط صورة الغلاف (https://...)"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-[11px] text-slate-200 text-left focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
          </div>

          {/* 3. بيانات التواصل للموقع */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Phone className="w-4 h-4 text-cyan-400" />
                <span>3. بيانات التواصل والمقر للموقع</span>
              </h3>
              <span className="text-[11px] text-slate-400">تظهر للعملاء في الرأس والتذييل وصفحة الحساب</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
              <div>
                <label className="block text-slate-300 mb-1">رقم الهاتف</label>
                <input
                  type="text"
                  dir="ltr"
                  value={draft.contactPhone}
                  onChange={(e) => setDraft((prev) => ({ ...prev, contactPhone: e.target.value }))}
                  placeholder="+2010..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-left focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1">رقم الواتساب</label>
                <input
                  type="text"
                  dir="ltr"
                  value={draft.contactWhatsapp}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, contactWhatsapp: e.target.value }))
                  }
                  placeholder="+2010..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-left focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1">البريد الإلكتروني</label>
                <input
                  type="email"
                  dir="ltr"
                  value={draft.contactEmail}
                  onChange={(e) => setDraft((prev) => ({ ...prev, contactEmail: e.target.value }))}
                  placeholder="booking@company.com"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-left focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1">المدينة</label>
                <input
                  type="text"
                  value={draft.city}
                  onChange={(e) => setDraft((prev) => ({ ...prev, city: e.target.value }))}
                  placeholder="الغردقة"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block text-slate-300 mb-1">العنوان التفصيلي / المقر</label>
              <input
                type="text"
                value={draft.address}
                onChange={(e) => setDraft((prev) => ({ ...prev, address: e.target.value }))}
                placeholder="مثال: مارينا الغردقة الجديدة · البحر الأحمر"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          {/* 4. سياسة الموقع والشروط */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>4. سياسة الموقع والشروط الخاصة بالمشترك</span>
              </h3>
              <span className="text-[11px] text-slate-400">تُعرض للعميل عند التسجيل وفي تذييل وصفحة الموقع</span>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">
                  السياسة العامة للموقع وشروط الخدمة (Site Policy)
                </label>
                <textarea
                  rows={3}
                  value={draft.sitePolicy}
                  onChange={(e) => setDraft((prev) => ({ ...prev, sitePolicy: e.target.value }))}
                  placeholder="اكتب سياسة موقعك وشروط الحجز والتعامل مع العملاء..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white leading-relaxed focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1.5">
                    ملخص سياسة الإلغاء والاسترداد للموقع
                  </label>
                  <textarea
                    rows={3}
                    value={draft.cancellationPolicySummary}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        cancellationPolicySummary: e.target.value
                      }))
                    }
                    placeholder="تفاصيل مواعيد الإلغاء المجاني والاسترداد..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white leading-relaxed focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1.5">
                    سياسة الخصوصية وحماية البيانات
                  </label>
                  <textarea
                    rows={3}
                    value={draft.privacyPolicySummary}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, privacyPolicySummary: e.target.value }))
                    }
                    placeholder="كيف يتم حفظ بيانات العميل والتذاكر..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white leading-relaxed focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 5. التحكم في المساعد الذكي ومسئول الحجز بالذكاء الاصطناعي */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Bot className="w-4 h-4 text-cyan-400" />
                <span>5. المساعد الذكي ومسئول الحجز بالذكاء الاصطناعي (AI Concierge)</span>
              </h3>
              <span className="text-[11px] text-emerald-300 bg-emerald-950/60 border border-emerald-700/40 px-2.5 py-0.5 rounded-lg inline-flex items-center gap-1">
                <Lock className="w-3 h-3" />
                <span>ترشيح من الخادم + أمان البطاقات البنكية</span>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {[
                {
                  id: 'advisory_and_booking' as const,
                  title: 'مستشار ومسئول حجز متكامل',
                  desc: 'يرد على العملاء، يرشّح أفضل العروض، ويُجهّز الحجز ويؤكده مباشرة (مع تحويل الدفع بالبطاقة لصفحة الدفع الآمنة).'
                },
                {
                  id: 'advisory_only' as const,
                  title: 'مستشار وموجّه عروض فقط',
                  desc: 'يجيب عن الأسئلة ويقترح الأنشطة والأسعار المتاحة، ويوجه العميل لزر الحجز داخل بطاقة النشاط بدون تأكيد حجز تلقائي.'
                },
                {
                  id: 'off' as const,
                  title: 'إيقاف المساعد الذكي',
                  desc: 'إخفاء نافذة المساعد الذكي تماماً عن عملاء هذا الموقع.'
                }
              ].map((opt) => {
                const active = (draft.aiAssistant?.mode || 'advisory_and_booking') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        aiAssistant: {
                          ...(prev.aiAssistant || { mode: 'advisory_and_booking' }),
                          mode: opt.id
                        }
                      }))
                    }
                    className={`text-right p-3.5 rounded-xl border transition-all cursor-pointer space-y-1.5 ${
                      active
                        ? 'bg-cyan-950/40 border-cyan-500 text-white shadow-sm'
                        : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs">{opt.title}</span>
                      <span
                        className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                          active ? 'border-cyan-400 bg-cyan-500' : 'border-slate-600'
                        }`}
                      >
                        {active && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{opt.desc}</p>
                  </button>
                );
              })}
            </div>

            {(draft.aiAssistant?.mode || 'advisory_and_booking') !== 'off' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-1">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1.5">
                    اسم المساعد الذكي الظاهر للعميل
                  </label>
                  <input
                    type="text"
                    value={draft.aiAssistant?.assistantName || ''}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        aiAssistant: {
                          ...(prev.aiAssistant || { mode: 'advisory_and_booking' }),
                          assistantName: e.target.value
                        }
                      }))
                    }
                    placeholder="مثال: مستشار رحلات البحر الأحمر"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1.5">
                    رسالة ترحيب مخصصة في بداية المحادثة (اختياري)
                  </label>
                  <input
                    type="text"
                    value={draft.aiAssistant?.welcomeMessage || ''}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        aiAssistant: {
                          ...(prev.aiAssistant || { mode: 'advisory_and_booking' }),
                          welcomeMessage: e.target.value
                        }
                      }))
                    }
                    placeholder="أهلاً بك! اسألني عن أفضل العروض والرحلات المناسبة لك اليوم"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-slate-300 font-semibold mb-1.5">
                    توجيهات إضافية يلتزم بها الذكاء الاصطناعي لعملاء موقعك (اختياري)
                  </label>
                  <textarea
                    rows={2}
                    value={draft.aiAssistant?.customInstructions || ''}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        aiAssistant: {
                          ...(prev.aiAssistant || { mode: 'advisory_and_booking' }),
                          customInstructions: e.target.value
                        }
                      }))
                    }
                    placeholder="مثال: ركّز على باقات العائلات ووضح شمول النقل المجاني من فنادق الغردقة عند الاستفسار."
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white leading-relaxed focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>
            )}

            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
              <span>
                يُرشّح الخادم أنشطتك وأسعارك فقط بناءً على طلب العميل قبل الإرسال للنموذج لتقليل التكلفة، ولا تُطلب أي بيانات بطاقة بنكية داخل المحادثة مطلقاً.
              </span>
            </div>
          </div>

          {/* 6. تنسيق وترتيب وإظهار المجموعات في صفحة العميل */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-cyan-400" />
                  <span>6. تنسيق وترتيب المجموعات (Collections) في صفحة العميل</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  رتّب تسلسل ظهور المجموعات (مثل: رحلات بحرية، رحلات غوص، رحلات سفاري) وتحكّم في إظهارها أو إخفائها في صفحتك.
                </p>
              </div>
              {resolvedOrderedCollections.length > 0 && (
                <button
                  type="button"
                  onClick={handleShowAllCollectionsResetOrder}
                  className="text-[11px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold cursor-pointer"
                >
                  إظهار الكل وترتيب افتراضي
                </button>
              )}
            </div>

            {resolvedOrderedCollections.length === 0 ? (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs text-slate-400 text-center">
                لا توجد مجموعات نشطة حالياً. أضف مجموعات من قائمة «إدارة نشاط ← إضافة مجموعات» لتظهر هنا للتحكم في ترتيبها.
              </div>
            ) : (
              <div className="space-y-2 text-xs">
                {resolvedOrderedCollections.map((entry, idx) => {
                  const { collection: col, visible } = entry;
                  return (
                    <div
                      key={`site-col-pref-${col.id}`}
                      className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3 transition-colors ${
                        visible
                          ? 'bg-slate-950/80 border-slate-800 text-white'
                          : 'bg-slate-950/40 border-slate-800/60 text-slate-500 opacity-75'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span className="w-6 h-6 rounded-lg bg-cyan-950 text-cyan-300 border border-cyan-800/40 flex items-center justify-center font-mono font-bold text-[11px] shrink-0">
                          {idx + 1}
                        </span>
                        {col.coverUrl && (
                          <img
                            src={col.coverUrl}
                            alt={col.name}
                            className="w-10 h-10 rounded-lg object-cover border border-slate-800 shrink-0"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="font-bold truncate">{col.name}</div>
                          <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-2 mt-0.5">
                            <span>{col.category}</span>
                            <span>·</span>
                            <span className="font-mono">{col.activityIds.length} أنشطة ورحلات</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMoveCollection(idx, -1)}
                          disabled={idx === 0}
                          title="تحريك للأعلى"
                          className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveCollection(idx, 1)}
                          disabled={idx === resolvedOrderedCollections.length - 1}
                          title="تحريك للأسفل"
                          className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleCollectionVisible(col.id)}
                          className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                            visible
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                              : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                          }`}
                        >
                          {visible ? (
                            <>
                              <Eye className="w-3.5 h-3.5" />
                              <span>ظاهرة</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              <span>مخفية</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center justify-end gap-3 border-t border-slate-800">
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>حفظ البيانات الأساسية وترتيب المجموعات</span>
              </button>
            </div>
          </div>
        </div>

        {/* Live Storefront Identity Preview Column */}
        <div className="xl:col-span-4 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 sticky top-20">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span>معاينة كيف يرى العميل موقعك</span>
              </h3>
            </div>

            <div
              className="border overflow-hidden transition-all"
              style={{
                backgroundColor: activeTemplateMeta.previewBg,
                borderColor: activeTemplateMeta.previewBorder,
                borderWidth: activeTemplateMeta.borderWidth,
                fontFamily: `'${currentTheme.fontFamily}', sans-serif`,
                borderRadius:
                  currentTheme.radiusMode === 'sharp'
                    ? '6px'
                    : currentTheme.radiusMode === 'rounded'
                      ? '20px'
                      : '14px',
                color: activeTemplateMeta.textPrimary
              }}
            >
              {/* Cover Image Banner */}
              <div className="relative h-28 overflow-hidden bg-slate-800 zanoza-media-overlay">
                {draft.coverImageUrl ? (
                  <img
                    src={draft.coverImageUrl}
                    alt={draft.siteName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    className="w-full h-full opacity-35"
                    style={{
                      background: `linear-gradient(135deg, ${activeColorMeta.primaryHex}, ${activeTemplateMeta.previewCard})`
                    }}
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
                <div className="absolute bottom-2.5 right-3 left-3 flex items-center gap-2.5">
                  <div
                    className="w-11 h-11 rounded-xl border border-white/25 bg-white/95 flex items-center justify-center overflow-hidden shrink-0 shadow"
                    style={{ color: activeColorMeta.primaryHex }}
                  >
                    {draft.logoUrl ? (
                      <img
                        src={draft.logoUrl}
                        alt={draft.siteName}
                        className="w-full h-full object-contain p-1"
                      />
                    ) : (
                      <span className="text-xs font-extrabold">{currentUser.avatarInitials}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 text-white">
                    <div className="text-xs font-bold truncate">
                      {draft.siteName || currentUser.companyName}
                    </div>
                    <div className="text-[10px] text-slate-200/90 font-mono truncate" dir="ltr">
                      {draft.domain || 'partner.sanosa.travel'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Site Body Preview */}
              <div className="p-4 space-y-3">
                <p
                  className="text-[11px] leading-relaxed"
                  style={{ color: activeTemplateMeta.textSecondary }}
                >
                  {draft.siteTagline || 'تجارب ورحلات سياحية حصرية مع حجز فوري وتذاكر إلكترونية.'}
                </p>

                {/* Sample Card */}
                <div
                  className="p-3 border space-y-2"
                  style={{
                    backgroundColor: activeTemplateMeta.previewCard,
                    borderColor: activeTemplateMeta.previewBorder,
                    borderWidth: activeTemplateMeta.borderWidth,
                    borderRadius: '12px'
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">بطاقة نشاط بصفحتك</span>
                    <span
                      className="text-[10px] font-bold px-2 py-0.5 rounded"
                      style={{
                        backgroundColor: activeColorMeta.softHex,
                        color: activeTemplateMeta.isLight
                          ? activeColorMeta.primaryHex
                          : activeColorMeta.textHex,
                        border: `1px solid ${activeColorMeta.borderHex}`
                      }}
                    >
                      {activeColorMeta.name}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] font-mono font-bold">1,450 ج.م · €45</span>
                    <span
                      className="px-3 py-1 text-[10px] font-bold rounded-lg"
                      style={{
                        backgroundColor: activeColorMeta.primaryHex,
                        color: activeColorMeta.buttonTextHex
                      }}
                    >
                      احجز الآن
                    </span>
                  </div>
                </div>

                {/* Contact & Policy summary */}
                <div
                  className="p-3 border space-y-1.5 text-[10px]"
                  style={{
                    backgroundColor: activeTemplateMeta.previewCard,
                    borderColor: activeTemplateMeta.previewBorder,
                    borderWidth: activeTemplateMeta.borderWidth,
                    borderRadius: '10px',
                    color: activeTemplateMeta.textSecondary
                  }}
                >
                  <div className="font-bold flex items-center gap-1.5">
                    <FileText className="w-3 h-3" style={{ color: activeColorMeta.primaryHex }} />
                    <span>سياسة الموقع وبيانات التواصل</span>
                  </div>
                  <p className="line-clamp-3 leading-relaxed">
                    {draft.sitePolicy || 'تطبق سياسة الحجز والإلغاء الخاصة بالموقع.'}
                  </p>
                  <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 opacity-85">
                    {draft.contactPhone && (
                      <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                        <Phone className="w-2.5 h-2.5" />
                        {draft.contactPhone}
                      </span>
                    )}
                    {draft.contactEmail && (
                      <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                        <Mail className="w-2.5 h-2.5" />
                        {draft.contactEmail}
                      </span>
                    )}
                    {draft.city && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-2.5 h-2.5" />
                        {draft.city}
                      </span>
                    )}
                  </div>
                </div>

                {/* Visible Ordered Collections Preview */}
                {resolvedOrderedCollections.length > 0 && (
                  <div
                    className="p-3 border space-y-1.5 text-[10px]"
                    style={{
                      backgroundColor: activeTemplateMeta.previewCard,
                      borderColor: activeTemplateMeta.previewBorder,
                      borderWidth: activeTemplateMeta.borderWidth,
                      borderRadius: '10px',
                      color: activeTemplateMeta.textSecondary
                    }}
                  >
                    <div className="font-bold flex items-center justify-between">
                      <span>المجموعات الظاهرة حسب ترتيبك:</span>
                      <span className="font-mono">
                        {resolvedOrderedCollections.filter((c) => c.visible).length} /{' '}
                        {resolvedOrderedCollections.length}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {resolvedOrderedCollections
                        .filter((c) => c.visible)
                        .map((c, i) => (
                          <span
                            key={`prev-col-${c.collection.id}`}
                            className="px-2 py-0.5 rounded font-semibold"
                            style={{
                              backgroundColor: activeColorMeta.softHex,
                              color: activeTemplateMeta.isLight
                                ? activeColorMeta.primaryHex
                                : activeColorMeta.textHex
                            }}
                          >
                            {i + 1}. {c.collection.name}
                          </span>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {siteSettings.updatedAt && (
              <div className="text-[11px] text-slate-400 bg-slate-950/70 border border-slate-800 rounded-xl p-3">
                آخر حفظ لبيانات الموقع:{' '}
                <strong className="text-cyan-300 font-mono">{siteSettings.updatedAt}</strong>
              </div>
            )}
          </div>
        </div>
      </form>
    </div>
  );
};
