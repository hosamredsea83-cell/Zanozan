import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2
} from 'lucide-react';
import type {
  AboutZanozaBenefitItem,
  AboutZanozaProfile,
  AboutZanozaStatItem
} from '../../types/masterReference';

interface AboutZanozaManagerProps {
  aboutZanoza: AboutZanozaProfile;
  onUpdateAboutZanoza: (patch: Partial<AboutZanozaProfile>) => void;
  onResetAboutZanoza?: () => Promise<AboutZanozaProfile>;
  onOpenPartnerWelcomePreview?: (inviteSubscriberId?: string) => void;
  onNotify?: (msg: string) => void;
}

export const AboutZanozaManager: React.FC<AboutZanozaManagerProps> = ({
  aboutZanoza,
  onUpdateAboutZanoza,
  onResetAboutZanoza,
  onOpenPartnerWelcomePreview,
  onNotify
}) => {
  const [draft, setDraft] = useState<AboutZanozaProfile>(aboutZanoza);
  const [newBenefitTitle, setNewBenefitTitle] = useState('');
  const [newBenefitAudience, setNewBenefitAudience] = useState('');
  const [newBenefitDesc, setNewBenefitDesc] = useState('');
  const [newStatLabel, setNewStatLabel] = useState('');
  const [newStatValue, setNewStatValue] = useState('');

  useEffect(() => {
    setDraft(aboutZanoza);
  }, [aboutZanoza]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateAboutZanoza({
      companyName: draft.companyName.trim() || aboutZanoza.companyName,
      tagline: draft.tagline.trim(),
      welcomeHeadline: draft.welcomeHeadline.trim(),
      heroSummary: draft.heroSummary.trim(),
      aboutTitle: draft.aboutTitle.trim() || 'من نحن',
      aboutStory: draft.aboutStory.trim(),
      missionStatement: draft.missionStatement.trim(),
      benefitsSectionTitle: draft.benefitsSectionTitle.trim(),
      benefitsSectionSubtitle: draft.benefitsSectionSubtitle.trim(),
      benefits: draft.benefits,
      highlights: draft.highlights,
      contactEmail: draft.contactEmail?.trim() || '',
      contactPhone: draft.contactPhone?.trim() || '',
      headquarters: draft.headquarters?.trim() || ''
    });
    onNotify?.('تم حفظ وتحديث بند «من نحن» ومميزات شركة SanoSa في بوابة الشركاء');
  };

  const handleAddBenefit = () => {
    if (!newBenefitTitle.trim() || !newBenefitDesc.trim()) return;
    const created: AboutZanozaBenefitItem = {
      id: `ben-${Date.now().toString(36)}`,
      title: newBenefitTitle.trim(),
      targetAudience: newBenefitAudience.trim() || 'جميع المشتركين والشركاء',
      description: newBenefitDesc.trim(),
      order: draft.benefits.length + 1,
      isActive: true
    };
    const nextBenefits = [...draft.benefits, created];
    setDraft((prev) => ({ ...prev, benefits: nextBenefits }));
    onUpdateAboutZanoza({ benefits: nextBenefits });
    setNewBenefitTitle('');
    setNewBenefitAudience('');
    setNewBenefitDesc('');
    onNotify?.(`تمت إضافة ميزة «${created.title}»`);
  };

  const handleToggleBenefit = (id: string) => {
    const nextBenefits = draft.benefits.map((b) =>
      b.id === id ? { ...b, isActive: !b.isActive } : b
    );
    setDraft((prev) => ({ ...prev, benefits: nextBenefits }));
    onUpdateAboutZanoza({ benefits: nextBenefits });
  };

  const handleDeleteBenefit = (id: string) => {
    const nextBenefits = draft.benefits.filter((b) => b.id !== id);
    setDraft((prev) => ({ ...prev, benefits: nextBenefits }));
    onUpdateAboutZanoza({ benefits: nextBenefits });
    onNotify?.('تم حذف الميزة من قائمة «من نحن»');
  };

  const handleUpdateBenefitField = (
    id: string,
    field: 'title' | 'description' | 'targetAudience',
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      benefits: prev.benefits.map((b) => (b.id === id ? { ...b, [field]: value } : b))
    }));
  };

  const handleAddStat = () => {
    if (!newStatLabel.trim() || !newStatValue.trim()) return;
    const item: AboutZanozaStatItem = {
      id: `stat-${Date.now().toString(36)}`,
      label: newStatLabel.trim(),
      value: newStatValue.trim()
    };
    const nextStats = [...draft.highlights, item];
    setDraft((prev) => ({ ...prev, highlights: nextStats }));
    onUpdateAboutZanoza({ highlights: nextStats });
    setNewStatLabel('');
    setNewStatValue('');
  };

  const handleRemoveStat = (id: string) => {
    const nextStats = draft.highlights.filter((s) => s.id !== id);
    setDraft((prev) => ({ ...prev, highlights: nextStats }));
    onUpdateAboutZanoza({ highlights: nextStats });
  };

  return (
    <form
      onSubmit={handleSaveProfile}
      className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-cyan-400" />
            <span>بند «من نحن» — تعريف شركة SanoSa ومميزات المشتركين</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            المحتوى المُعرّف هنا يظهر مباشرة كواجهة استقبال رئيسية في بوابة دخول الشركاء والمشتركين قبل بدء خطوات التسجيل.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenPartnerWelcomePreview && (
            <button
              type="button"
              onClick={() => onOpenPartnerWelcomePreview()}
              className="zanoza-accent-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>معاينة صفحة «من نحن» في بوابة الشركاء</span>
            </button>
          )}
          {onResetAboutZanoza && (
            <button
              type="button"
              onClick={async () => {
                const reset = await onResetAboutZanoza();
                setDraft(reset);
                onNotify?.('تمت استعادة النص الافتراضي لبند «من نحن»');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>استعادة الافتراضي</span>
            </button>
          )}
        </div>
      </div>

      {/* Section 1: Company Identity & Welcome Hero */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-4 text-xs">
        <div className="text-sm font-bold text-cyan-300">1. الهوية والرسالة الترحيبية الأولى</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">اسم الشركة / المنصة</label>
            <input
              type="text"
              required
              value={draft.companyName}
              onChange={(e) => setDraft((p) => ({ ...p, companyName: e.target.value }))}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">الشعار التعريفي المختصر</label>
            <input
              type="text"
              value={draft.tagline}
              onChange={(e) => setDraft((p) => ({ ...p, tagline: e.target.value }))}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-slate-300 font-semibold mb-1.5">العنوان الترحيبي الرئيسي</label>
            <input
              type="text"
              required
              value={draft.welcomeHeadline}
              onChange={(e) => setDraft((p) => ({ ...p, welcomeHeadline: e.target.value }))}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-slate-300 font-semibold mb-1.5">الملخص الترحيبي أعلى الصفحة</label>
            <textarea
              rows={2}
              value={draft.heroSummary}
              onChange={(e) => setDraft((p) => ({ ...p, heroSummary: e.target.value }))}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white leading-relaxed focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>
      </div>

      {/* Section 2: Full About SanoSa Story */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-4 text-xs">
        <div className="text-sm font-bold text-cyan-300">2. وصف شركة SanoSa الكامل («من نحن»)</div>
        <div className="space-y-3.5">
          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">عنوان قسم «من نحن»</label>
            <input
              type="text"
              required
              value={draft.aboutTitle}
              onChange={(e) => setDraft((p) => ({ ...p, aboutTitle: e.target.value }))}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">
              الوصف الكامل للشركة ونشاطها وآلية عملها
            </label>
            <textarea
              rows={5}
              required
              value={draft.aboutStory}
              onChange={(e) => setDraft((p) => ({ ...p, aboutStory: e.target.value }))}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-white leading-relaxed focus:outline-none focus:border-cyan-500"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">رسالة ورؤية SanoSa</label>
            <textarea
              rows={2}
              value={draft.missionStatement}
              onChange={(e) => setDraft((p) => ({ ...p, missionStatement: e.target.value }))}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white leading-relaxed focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        {/* Highlights */}
        <div className="pt-3 border-t border-slate-800 space-y-2.5">
          <div className="text-slate-200 font-bold">ركائز تعريفية سريعة أسفل الوصف</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {draft.highlights.map((st) => (
              <div
                key={st.id}
                className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-[11px] text-cyan-300 font-bold">{st.label}</div>
                  <div className="text-xs text-white font-semibold mt-0.5">{st.value}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveStat(st.id)}
                  className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer shrink-0"
                  title="حذف"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={newStatLabel}
              onChange={(e) => setNewStatLabel(e.target.value)}
              placeholder="العنوان (مثال: نطاق التشغيل)"
              className="sm:col-span-4 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
            />
            <input
              type="text"
              value={newStatValue}
              onChange={(e) => setNewStatValue(e.target.value)}
              placeholder="القيمة أو التوضيح..."
              className="sm:col-span-7 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
            />
            <button
              type="button"
              onClick={handleAddStat}
              className="sm:col-span-1 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded-lg px-2 py-1.5 font-bold cursor-pointer"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* Section 3: Partner & Subscriber Benefits */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-4 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="text-sm font-bold text-emerald-300 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            <span>3. المميزات المقدمة للمشتركين وشركاء SanoSa ({draft.benefits.length})</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">عنوان قسم المميزات</label>
            <input
              type="text"
              value={draft.benefitsSectionTitle}
              onChange={(e) => setDraft((p) => ({ ...p, benefitsSectionTitle: e.target.value }))}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-semibold mb-1">العنوان الفرعي لقسم المميزات</label>
            <input
              type="text"
              value={draft.benefitsSectionSubtitle}
              onChange={(e) => setDraft((p) => ({ ...p, benefitsSectionSubtitle: e.target.value }))}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {draft.benefits.map((b, idx) => (
            <div
              key={b.id}
              className={`bg-slate-900 border rounded-xl p-3.5 space-y-2.5 ${
                b.isActive ? 'border-slate-800' : 'border-slate-800/40 opacity-60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-bold text-cyan-300">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleBenefit(b.id)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                      b.isActive
                        ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-700/40'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {b.isActive ? 'ظاهرة' : 'مخفية'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteBenefit(b.id)}
                    className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer"
                    title="حذف الميزة"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={b.title}
                onChange={(e) => handleUpdateBenefitField(b.id, 'title', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold"
              />
              <input
                type="text"
                value={b.targetAudience || ''}
                onChange={(e) => handleUpdateBenefitField(b.id, 'targetAudience', e.target.value)}
                placeholder="الفئة المستفيدة (مثال: أصحاب الأنشطة)"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-cyan-300 text-[11px]"
              />
              <textarea
                rows={2}
                value={b.description}
                onChange={(e) => handleUpdateBenefitField(b.id, 'description', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-300 leading-relaxed"
              />
            </div>
          ))}
        </div>

        {/* Add Benefit Row */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3 space-y-2">
          <div className="text-[11px] font-bold text-slate-200">إضافة ميزة جديدة للمشتركين</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <input
              type="text"
              value={newBenefitTitle}
              onChange={(e) => setNewBenefitTitle(e.target.value)}
              placeholder="عنوان الميزة *"
              className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
            />
            <input
              type="text"
              value={newBenefitAudience}
              onChange={(e) => setNewBenefitAudience(e.target.value)}
              placeholder="الفئة المستفيدة (اختياري)"
              className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
            />
            <textarea
              rows={2}
              value={newBenefitDesc}
              onChange={(e) => setNewBenefitDesc(e.target.value)}
              placeholder="شرح الميزة وما تحققه للمشترك أو الشريك *"
              className="md:col-span-2 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleAddBenefit}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة الميزة للقائمة</span>
            </button>
          </div>
        </div>
      </div>

      {/* Section 4: Contact Info */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3 text-xs">
        <div className="text-sm font-bold text-slate-200">4. بيانات التواصل والمقر</div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="flex items-center gap-1 text-slate-300 font-semibold mb-1">
              <Mail className="w-3.5 h-3.5 text-cyan-400" />
              <span>البريد الإلكتروني للشراكات</span>
            </label>
            <input
              type="email"
              dir="ltr"
              value={draft.contactEmail || ''}
              onChange={(e) => setDraft((p) => ({ ...p, contactEmail: e.target.value }))}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
            />
          </div>
          <div>
            <label className="flex items-center gap-1 text-slate-300 font-semibold mb-1">
              <Phone className="w-3.5 h-3.5 text-cyan-400" />
              <span>هاتف / واتساب دعم الشركاء</span>
            </label>
            <input
              type="text"
              dir="ltr"
              value={draft.contactPhone || ''}
              onChange={(e) => setDraft((p) => ({ ...p, contactPhone: e.target.value }))}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
            />
          </div>
          <div>
            <label className="flex items-center gap-1 text-slate-300 font-semibold mb-1">
              <MapPin className="w-3.5 h-3.5 text-cyan-400" />
              <span>المقر الرئيسي</span>
            </label>
            <input
              type="text"
              value={draft.headquarters || ''}
              onChange={(e) => setDraft((p) => ({ ...p, headquarters: e.target.value }))}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
            />
          </div>
        </div>
      </div>

      {/* Save Submit */}
      <div className="flex justify-end">
        <button
          type="submit"
          className="zanoza-accent-btn inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>حفظ تعديلات بند «من نحن»</span>
        </button>
      </div>
    </form>
  );
};
