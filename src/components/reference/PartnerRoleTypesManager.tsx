import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  ExternalLink,
  FileText,
  Layers,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  X
} from 'lucide-react';
import type { AppUser } from '../../types/auth';
import type {
  MasterDocumentRefItem,
  PartnerCategoryScope,
  PartnerOnboardingDocDef,
  PartnerOnboardingFieldDef,
  PartnerOnboardingFieldType,
  PartnerRoleTypeDefinition
} from '../../types/masterReference';
import type { PersonProfileRole } from '../../types/personProfile';
import { buildInitialMasterDocumentsCatalog } from '../../db/localMasterReferenceDb';

interface PartnerRoleTypesManagerProps {
  currentUser: AppUser;
  partnerRoleTypes: PartnerRoleTypeDefinition[];
  masterDocumentsCatalog?: MasterDocumentRefItem[];
  onCreateMasterDocument?: (input: {
    label: string;
    docType: PartnerOnboardingDocDef['docType'];
    dedupKey?: string;
    description?: string;
    defaultRequired?: boolean;
    requiresDocNumber?: boolean;
    requiresExpiryDate?: boolean;
  }) => MasterDocumentRefItem;
  onCreatePartnerRoleType: (input: {
    name: string;
    description: string;
    categoryScope: PartnerCategoryScope;
    authRoleKey: PartnerRoleTypeDefinition['authRoleKey'];
    personProfileRoles: PartnerRoleTypeDefinition['personProfileRoles'];
    requiresAssetCreation?: 'none' | 'vehicle' | 'equipment';
    onboardingFields?: PartnerOnboardingFieldDef[];
    requiredDocuments?: PartnerOnboardingDocDef[];
  }) => PartnerRoleTypeDefinition;
  onUpdatePartnerRoleType: (id: string, patch: Partial<PartnerRoleTypeDefinition>) => void;
  onDeletePartnerRoleType: (id: string) => void;
  onOpenPartnerWelcomePreview?: (inviteSubscriberId?: string) => void;
  onNotify?: (msg: string) => void;
}

const SCOPE_LABELS: Record<PartnerCategoryScope, string> = {
  platform_subscriber: 'مشترك ومنظم نشاط (Subscriber)',
  service_partner: 'شريك خدمة وأصول (Service Partner)',
  operating_partner: 'شريك تشغيل ميداني (Operating Partner)'
};

const AUTH_ROLE_OPTIONS: Array<{
  key: PartnerRoleTypeDefinition['authRoleKey'];
  label: string;
  defaultPersonRoles: PersonProfileRole[];
}> = [
  {
    key: 'subscriber_owner',
    label: 'مشترك / صاحب نشاط',
    defaultPersonRoles: ['platform_member', 'activity_owner']
  },
  {
    key: 'equipment_owner',
    label: 'صاحب معدة / أصل بحري أو بري',
    defaultPersonRoles: ['platform_member', 'equipment_owner']
  },
  {
    key: 'driver',
    label: 'سائق / صاحب سيارة نقل سياحي',
    defaultPersonRoles: ['platform_member', 'driver_vehicle_owner']
  },
  {
    key: 'tour_guide',
    label: 'مرشد / غطاس / منفّذ ميداني',
    defaultPersonRoles: ['platform_member', 'crew_rep']
  },
  {
    key: 'delegate',
    label: 'مندوب مبيعات وتشغيل',
    defaultPersonRoles: ['platform_member', 'crew_rep']
  },
  {
    key: 'trip_coordinator',
    label: 'منسق رحلات / أنشطة (تجهيز طاقم)',
    defaultPersonRoles: ['platform_member', 'crew_rep']
  },
  {
    key: 'bazaar_owner',
    label: 'صاحب بازار سياحي (إحالة وعمولة)',
    defaultPersonRoles: ['platform_member', 'crew_rep']
  }
];

const DOC_TYPE_OPTIONS: Array<{
  docType: PartnerOnboardingDocDef['docType'];
  label: string;
  defaultDedupKey: string;
}> = [
  { docType: 'national_id', label: 'بطاقة رقم قومي / جواز سفر', defaultDedupKey: 'national_id' },
  { docType: 'driver_license', label: 'رخصة قيادة مهنية', defaultDedupKey: 'driver_license' },
  { docType: 'vehicle_license', label: 'رخصة تسيير سيارة', defaultDedupKey: 'vehicle_license' },
  { docType: 'equipment_permit', label: 'تصريح / شهادة تشغيل معدة أو غوص', defaultDedupKey: 'equipment_permit' },
  { docType: 'insurance', label: 'وثيقة تأمين', defaultDedupKey: 'vehicle_insurance' },
  { docType: 'commercial_register', label: 'سجل تجاري / ترخيص سياحي', defaultDedupKey: 'commercial_register' },
  { docType: 'technical_inspection', label: 'شهادة فحص فني وسلامة', defaultDedupKey: 'technical_inspection' },
  { docType: 'other', label: 'صورة أو مستند إضافي (سيارة / كارنيه / أخرى)', defaultDedupKey: 'other_doc' }
];

const FIELD_TYPE_LABELS: Record<PartnerOnboardingFieldType, string> = {
  text: 'نص',
  number: 'رقم',
  date: 'تاريخ',
  select: 'قائمة اختيارات'
};

export const PartnerRoleTypesManager: React.FC<PartnerRoleTypesManagerProps> = ({
  currentUser,
  partnerRoleTypes,
  masterDocumentsCatalog,
  onCreateMasterDocument,
  onCreatePartnerRoleType,
  onUpdatePartnerRoleType,
  onDeletePartnerRoleType,
  onOpenPartnerWelcomePreview,
  onNotify
}) => {
  const effectiveDocumentsCatalog = (
    masterDocumentsCatalog && masterDocumentsCatalog.length > 0
      ? masterDocumentsCatalog
      : buildInitialMasterDocumentsCatalog()
  ).filter((d) => d.isActive !== false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [copiedMode, setCopiedMode] = useState<'general' | 'invite' | null>(null);

  // Role Form State
  const [nameInput, setNameInput] = useState('');
  const [descInput, setDescInput] = useState('');
  const [scopeInput, setScopeInput] = useState<PartnerCategoryScope>('operating_partner');
  const [authRoleInput, setAuthRoleInput] =
    useState<PartnerRoleTypeDefinition['authRoleKey']>('driver');
  const [assetCreationInput, setAssetCreationInput] = useState<'none' | 'vehicle' | 'equipment'>(
    'none'
  );
  const [fieldsInput, setFieldsInput] = useState<PartnerOnboardingFieldDef[]>([]);
  const [docsInput, setDocsInput] = useState<PartnerOnboardingDocDef[]>([]);

  // Inline Field Builder inside Form
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldKey, setNewFieldKey] = useState('');
  const [newFieldType, setNewFieldType] = useState<PartnerOnboardingFieldType>('text');
  const [newFieldOptionsText, setNewFieldOptionsText] = useState('');
  const [newFieldRequired, setNewFieldRequired] = useState(true);

  // Inline Doc Builder inside Form
  const [newDocLabel, setNewDocLabel] = useState('');
  const [newDocType, setNewDocType] = useState<PartnerOnboardingDocDef['docType']>('other');
  const [newDocDedupKey, setNewDocDedupKey] = useState('');
  const [newDocDesc, setNewDocDesc] = useState('');
  const [newDocRequired, setNewDocRequired] = useState(true);
  const [newDocReqNumber, setNewDocReqNumber] = useState(true);
  const [newDocReqExpiry, setNewDocReqExpiry] = useState(false);

  const generalPortalUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?portal=partner`
      : 'https://partner.sanosa.com/?portal=partner';

  const invitePortalUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?portal=partner&invite=${encodeURIComponent(currentUser.id)}`
      : `https://partner.sanosa.com/?portal=partner&invite=${encodeURIComponent(currentUser.id)}`;

  const handleCopyLink = (mode: 'general' | 'invite') => {
    const url = mode === 'general' ? generalPortalUrl : invitePortalUrl;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(url);
    }
    setCopiedMode(mode);
    onNotify?.(
      mode === 'general'
        ? 'تم نسخ رابط بوابة ترحيب الشركاء العام'
        : 'تم نسخ رابط دعوة الشركاء الخاص بشركتك'
    );
    window.setTimeout(() => setCopiedMode(null), 2500);
  };

  const applyPersonaPreset = (presetKey: 'bazaar_owner' | 'photographer' | 'dive_center' | 'blank') => {
    const pickDocFromCatalog = (dedupKey: string, fallbackLabel: string, docType: PartnerOnboardingDocDef['docType'], required = true): PartnerOnboardingDocDef => {
      const found = effectiveDocumentsCatalog.find((d) => d.dedupKey === dedupKey);
      if (found) {
        return {
          id: `doc-${found.dedupKey}-${Date.now().toString(36)}`,
          masterDocId: found.id,
          docType: found.docType,
          dedupKey: found.dedupKey,
          label: found.label,
          description: found.description,
          required,
          requiresDocNumber: found.requiresDocNumber,
          requiresExpiryDate: found.requiresExpiryDate
        };
      }
      return {
        id: `doc-${dedupKey}-${Date.now().toString(36)}`,
        docType,
        dedupKey,
        label: fallbackLabel,
        required,
        requiresDocNumber: true
      };
    };

    if (presetKey === 'bazaar_owner') {
      setNameInput('صاحب بازار');
      setDescInput('مالك بازار سياحي أو متجر هدايا وتذكارات يستقبل الوفود السياحية ضمن برامج المنصة.');
      setScopeInput('service_partner');
      setAuthRoleInput('bazaar_owner');
      setAssetCreationInput('none');
      setFieldsInput([
        {
          id: `fld-baz-name-${Date.now().toString(36)}`,
          key: 'bazaar_trade_name',
          label: 'الاسم التجاري للبازار / المحل',
          fieldType: 'text',
          placeholder: 'مثال: بازار اللؤلؤة للهدايا والبردي',
          required: true
        },
        {
          id: `fld-baz-specialty-${Date.now().toString(36)}`,
          key: 'bazaar_specialty',
          label: 'نشاط وتخصص البازار',
          fieldType: 'select',
          options: ['عطور وبرديات وهدايا', 'تحف ومشغولات يدوية', 'ملابس ومنتجات بحرية', 'بازار شامل'],
          required: true
        },
        {
          id: `fld-baz-base-${Date.now().toString(36)}`,
          key: 'operating_base',
          label: 'منطقة / موقع التمركز الرئيسي',
          fieldType: 'text',
          required: true
        }
      ]);
      setDocsInput([
        pickDocFromCatalog('national_id', 'صورة بطاقة الرقم القومي أو جواز السفر', 'national_id', true),
        pickDocFromCatalog('commercial_register', 'صورة السجل التجاري أو الترخيص السياحي', 'commercial_register', true),
        pickDocFromCatalog('tax_card', 'صورة البطاقة الضريبية', 'other', true),
        pickDocFromCatalog('bazaar_license', 'ترخيص محل / بازار سياحي أو غرفة السياحة', 'commercial_register', true),
        pickDocFromCatalog('venue_photo', 'صورة واجهة المقر أو البازار', 'other', false)
      ]);
      return;
    }

    if (presetKey === 'photographer') {
      setNameInput('مصور رحلات سياحية');
      setDescInput('مصور فوتوغرافي وفيديو ومصور درون لتغطية الرحلات البحرية والصحراوية.');
      setScopeInput('operating_partner');
      setAuthRoleInput('tour_guide');
      setAssetCreationInput('none');
      setFieldsInput([
        {
          id: `fld-ph-gear-${Date.now().toString(36)}`,
          key: 'camera_gear_type',
          label: 'تخصص التصوير والمعدات',
          fieldType: 'select',
          options: ['تصوير بحري وتحت الماء', 'تصوير صحراوي وسفاري', 'فيديو ومونتاج شامل'],
          required: true
        }
      ]);
      setDocsInput([
        pickDocFromCatalog('national_id', 'صورة بطاقة الرقم القومي أو جواز السفر', 'national_id', true)
      ]);
      return;
    }

    if (presetKey === 'dive_center') {
      setNameInput('صاحب مركز غوص');
      setDescInput('مركز غوص وأنشطة بحرية معتمد يقدّم برامج الغوص والدورات والمعدات.');
      setScopeInput('platform_subscriber');
      setAuthRoleInput('subscriber_owner');
      setAssetCreationInput('equipment');
      setFieldsInput([
        {
          id: `fld-dc-cdws-${Date.now().toString(36)}`,
          key: 'cdws_center_code',
          label: 'رقم تسجيل غرفة الغوص (CDWS)',
          fieldType: 'text',
          required: true
        },
        {
          id: `fld-dc-marina-${Date.now().toString(36)}`,
          key: 'operating_base',
          label: 'مرسى أو مقر التمركز الرئيسي',
          fieldType: 'text',
          required: true
        }
      ]);
      setDocsInput([
        pickDocFromCatalog('national_id', 'صورة بطاقة الرقم القومي أو جواز السفر', 'national_id', true),
        pickDocFromCatalog('commercial_register', 'صورة السجل التجاري أو الترخيص السياحي', 'commercial_register', true),
        pickDocFromCatalog('equipment_permit', 'رخصة أو تصريح تشغيل المعدة / الملاحة', 'equipment_permit', true)
      ]);
      return;
    }

    setNameInput('');
    setDescInput('');
    setScopeInput('operating_partner');
    setAuthRoleInput('tour_guide');
    setAssetCreationInput('none');
    setFieldsInput([]);
    setDocsInput([
      pickDocFromCatalog('national_id', 'صورة بطاقة الرقم القومي أو جواز السفر', 'national_id', true)
    ]);
  };

  const openCreateForm = (preset: 'bazaar_owner' | 'photographer' | 'dive_center' | 'blank' = 'blank') => {
    setEditingId(null);
    applyPersonaPreset(preset);
    setShowForm(true);
  };

  const openEditForm = (role: PartnerRoleTypeDefinition) => {
    setEditingId(role.id);
    setNameInput(role.name);
    setDescInput(role.description);
    setScopeInput(role.categoryScope);
    setAuthRoleInput(role.authRoleKey);
    setAssetCreationInput(role.requiresAssetCreation ?? 'none');
    setFieldsInput([...(role.onboardingFields || [])]);
    setDocsInput([...(role.requiredDocuments || [])]);
    setShowForm(true);
  };

  const toggleCatalogDocForRole = (catDoc: MasterDocumentRefItem) => {
    const keyLower = catDoc.dedupKey.trim().toLowerCase();
    const exists = docsInput.some(
      (d) => d.dedupKey.trim().toLowerCase() === keyLower || d.masterDocId === catDoc.id
    );
    if (exists) {
      setDocsInput((prev) =>
        prev.filter(
          (d) => d.dedupKey.trim().toLowerCase() !== keyLower && d.masterDocId !== catDoc.id
        )
      );
    } else {
      setDocsInput((prev) => [
        ...prev,
        {
          id: `doc-${catDoc.dedupKey}-${Date.now().toString(36)}`,
          masterDocId: catDoc.id,
          docType: catDoc.docType,
          dedupKey: catDoc.dedupKey,
          label: catDoc.label,
          description: catDoc.description,
          required: catDoc.defaultRequired,
          requiresDocNumber: catDoc.requiresDocNumber,
          requiresExpiryDate: catDoc.requiresExpiryDate
        }
      ]);
    }
  };

  const handleAddFieldToForm = () => {
    const label = newFieldLabel.trim();
    if (!label) return;
    const key =
      newFieldKey.trim() ||
      `fld_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 4)}`;
    const parsedOptions =
      newFieldType === 'select'
        ? newFieldOptionsText
            .split(/[،,]+/)
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;
    setFieldsInput((prev) => [
      ...prev,
      {
        id: `fld-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 4)}`,
        key,
        label,
        fieldType: newFieldType,
        options: parsedOptions,
        required: newFieldRequired
      }
    ]);
    setNewFieldLabel('');
    setNewFieldKey('');
    setNewFieldOptionsText('');
  };

  const handleAddDocToForm = () => {
    const label = newDocLabel.trim();
    if (!label) return;
    const preset = DOC_TYPE_OPTIONS.find((o) => o.docType === newDocType);
    const dedupKey =
      newDocDedupKey.trim() ||
      (newDocType === 'other'
        ? `doc_${Date.now().toString(36)}`
        : preset?.defaultDedupKey || newDocType);

    let createdMasterId: string | undefined;
    if (onCreateMasterDocument) {
      const existsInCatalog = effectiveDocumentsCatalog.find(
        (d) => d.dedupKey.toLowerCase() === dedupKey.toLowerCase() || d.label === label
      );
      if (existsInCatalog) {
        createdMasterId = existsInCatalog.id;
      } else {
        const createdMaster = onCreateMasterDocument({
          label,
          docType: newDocType,
          dedupKey,
          description: newDocDesc.trim() || undefined,
          defaultRequired: newDocRequired,
          requiresDocNumber: newDocReqNumber,
          requiresExpiryDate: newDocReqExpiry
        });
        createdMasterId = createdMaster.id;
      }
    }

    setDocsInput((prev) => [
      ...prev,
      {
        id: `doc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 4)}`,
        masterDocId: createdMasterId,
        docType: newDocType,
        dedupKey,
        label,
        description: newDocDesc.trim() || undefined,
        required: newDocRequired,
        requiresDocNumber: newDocReqNumber,
        requiresExpiryDate: newDocReqExpiry
      }
    ]);
    setNewDocLabel('');
    setNewDocDedupKey('');
    setNewDocDesc('');
  };

  const handleSubmitRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    const roleMeta = AUTH_ROLE_OPTIONS.find((r) => r.key === authRoleInput);
    const personRoles = roleMeta?.defaultPersonRoles ?? ['platform_member'];

    if (editingId) {
      onUpdatePartnerRoleType(editingId, {
        name: nameInput.trim(),
        description: descInput.trim(),
        categoryScope: scopeInput,
        authRoleKey: authRoleInput,
        personProfileRoles: personRoles,
        requiresAssetCreation: assetCreationInput,
        onboardingFields: fieldsInput,
        requiredDocuments: docsInput
      });
      onNotify?.(`تم تحديث شخصية الشريك «${nameInput.trim()}» ومستنداتها`);
    } else {
      onCreatePartnerRoleType({
        name: nameInput.trim(),
        description: descInput.trim(),
        categoryScope: scopeInput,
        authRoleKey: authRoleInput,
        personProfileRoles: personRoles,
        requiresAssetCreation: assetCreationInput,
        onboardingFields: fieldsInput,
        requiredDocuments: docsInput
      });
      onNotify?.(`تمت إضافة شخصية «${nameInput.trim()}» إلى إدارة المرجع وستظهر مباشرة للمشتركين`);
    }
    setShowForm(false);
    setEditingId(null);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-5">
      {/* Header + Portal Links */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-cyan-400" />
            <span>بند أنواع الشركاء والمشتركين وبوابة الاستقبال (Partner Onboarding)</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            كتالوج ديناميكي غير ثابت لشخصيات الشركاء والمشتركين (الاسم، الوصف، البيانات الخاصة، ومستندات/صور التوثيق). ما تضيفه هنا يظهر مباشرة في صفحة ترحيب الشريك المعزولة عن العميل.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenPartnerWelcomePreview && (
            <button
              type="button"
              onClick={() => onOpenPartnerWelcomePreview()}
              className="zanoza-accent-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>معاينة بوابة ترحيب الشركاء</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => openCreateForm('bazaar_owner')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-200 text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>إضافة سريع: صاحب بازار</span>
          </button>
          <button
            type="button"
            onClick={() => openCreateForm('blank')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة شخصية مشترك جديدة</span>
          </button>
        </div>
      </div>

      {/* Isolated Partner Links Banner (Hidden from Customer UI) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 bg-slate-950 border border-slate-800 rounded-xl p-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>الرابط العام لبوابة الشركاء (Service & Operating Partner)</span>
            </span>
            <span className="text-[10px] text-slate-400">معزول تماماً عن واجهة العميل</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              dir="ltr"
              value={generalPortalUrl}
              className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-slate-300"
            />
            <button
              type="button"
              onClick={() => handleCopyLink('general')}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
            >
              {copiedMode === 'general' ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>نسخ</span>
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>رابط دعوة خاص باسم شركتك ({currentUser.companyName})</span>
            </span>
            {onOpenPartnerWelcomePreview && (
              <button
                type="button"
                onClick={() => onOpenPartnerWelcomePreview(currentUser.id)}
                className="text-[10px] text-amber-300 hover:underline font-bold cursor-pointer"
              >
                معاينة رابط الدعوة ↗
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              dir="ltr"
              value={invitePortalUrl}
              className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-slate-300"
            />
            <button
              type="button"
              onClick={() => handleCopyLink('invite')}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
            >
              {copiedMode === 'invite' ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>نسخ الدعوة</span>
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Role Form */}
      {showForm && (
        <form
          onSubmit={handleSubmitRole}
          className="bg-slate-950 border border-cyan-500/40 rounded-2xl p-5 space-y-5 text-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h4 className="text-sm font-bold text-cyan-300 flex items-center gap-2">
              <UserCheck className="w-4 h-4" />
              <span>
                {editingId
                  ? `تعديل صفة الشريك: ${nameInput}`
                  : 'إضافة صفة شريك / مشترك جديدة (قابلة للزيادة)'}
              </span>
            </h4>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {!editingId && (
            <div className="flex flex-wrap items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl p-2.5">
              <span className="text-[11px] font-bold text-slate-300">نماذج شخصيات سريعة:</span>
              <button
                type="button"
                onClick={() => applyPersonaPreset('bazaar_owner')}
                className="px-2.5 py-1 rounded-lg bg-amber-950/60 hover:bg-amber-900/60 border border-amber-500/40 text-amber-200 text-[11px] font-bold cursor-pointer"
              >
                + صاحب بازار
              </button>
              <button
                type="button"
                onClick={() => applyPersonaPreset('photographer')}
                className="px-2.5 py-1 rounded-lg bg-cyan-950/60 hover:bg-cyan-900/60 border border-cyan-500/40 text-cyan-200 text-[11px] font-bold cursor-pointer"
              >
                + مصور رحلات
              </button>
              <button
                type="button"
                onClick={() => applyPersonaPreset('dive_center')}
                className="px-2.5 py-1 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-500/40 text-emerald-200 text-[11px] font-bold cursor-pointer"
              >
                + صاحب مركز غوص
              </button>
              <button
                type="button"
                onClick={() => applyPersonaPreset('blank')}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] cursor-pointer"
              >
                تفريغ (شخصية مخصصة)
              </button>
            </div>
          )}

          {/* Basic Meta */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] text-slate-300 mb-1">اسم الشخصية / المشترك *</label>
              <input
                type="text"
                required
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="مثال: صاحب بازار / مصور رحلات"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-300 mb-1">التصنيف في البوابة</label>
              <select
                value={scopeInput}
                onChange={(e) => setScopeInput(e.target.value as PartnerCategoryScope)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-cyan-500"
              >
                <option value="operating_partner">Operating Partner (شريك تشغيل)</option>
                <option value="service_partner">Service Partner (شريك خدمة وأصول)</option>
                <option value="platform_subscriber">Platform Subscriber (مشترك وصاحب نشاط)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-slate-300 mb-1">صلاحيات لوحة الدخول</label>
              <select
                value={authRoleInput}
                onChange={(e) =>
                  setAuthRoleInput(e.target.value as PartnerRoleTypeDefinition['authRoleKey'])
                }
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-cyan-500"
              >
                {AUTH_ROLE_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-slate-300 mb-1">تسجيل أصل تلقائي عند الانضمام</label>
              <select
                value={assetCreationInput}
                onChange={(e) =>
                  setAssetCreationInput(e.target.value as 'none' | 'vehicle' | 'equipment')
                }
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-cyan-500"
              >
                <option value="none">بدون أصل (بيانات ومستندات فقط)</option>
                <option value="vehicle">تسجيل سيارة / وسيلة نقل</option>
                <option value="equipment">تسجيل معدة / مركب / باجي</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-slate-300 mb-1">
              الوصف التعريفي (يظهر للشريك أثناء الترحيب لمساعدته في اختيار صفته)
            </label>
            <textarea
              rows={2}
              value={descInput}
              onChange={(e) => setDescInput(e.target.value)}
              placeholder="اشرح مهام هذا الشريك ودوره في المنصة..."
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Dynamic Fields Builder */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-amber-300 flex items-center gap-1.5">
                <Layers className="w-4 h-4" />
                <span>البيانات التخصصية المطلوبة من هذا الدور ({fieldsInput.length})</span>
              </span>
              <span className="text-[10px] text-slate-400">
                تظهر فقط إذا اختار الشريك هذا الدور، وتُدمج تلقائياً دون تكرار إذا تشابه المفتاح (key)
              </span>
            </div>

            {fieldsInput.length > 0 && (
              <div className="space-y-1.5">
                {fieldsInput.map((f) => (
                  <div
                    key={f.id}
                    className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-white">{f.label}</span>
                      <span className="text-[10px] font-mono text-cyan-300">{f.key}</span>
                      <span className="text-[10px] text-slate-400">
                        · {FIELD_TYPE_LABELS[f.fieldType]}
                        {f.required ? ' · إجباري' : ' · اختياري'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFieldsInput((prev) => prev.filter((x) => x.id !== f.id))}
                      className="text-rose-400 hover:text-rose-300 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-slate-800">
              <input
                type="text"
                value={newFieldLabel}
                onChange={(e) => setNewFieldLabel(e.target.value)}
                placeholder="اسم الحقل (مثال: رقم الرخصة)"
                className="sm:col-span-4 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
              />
              <input
                type="text"
                value={newFieldKey}
                onChange={(e) => setNewFieldKey(e.target.value)}
                placeholder="مفتاح الربط (اختياري بالإنجليزية)"
                dir="ltr"
                className="sm:col-span-3 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs font-mono"
              />
              <select
                value={newFieldType}
                onChange={(e) => setNewFieldType(e.target.value as PartnerOnboardingFieldType)}
                className="sm:col-span-2 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-white text-xs"
              >
                <option value="text">نص</option>
                <option value="number">رقم</option>
                <option value="date">تاريخ</option>
                <option value="select">قائمة</option>
              </select>
              <label className="sm:col-span-2 flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newFieldRequired}
                  onChange={(e) => setNewFieldRequired(e.target.checked)}
                />
                <span>إجباري</span>
              </label>
              <button
                type="button"
                onClick={handleAddFieldToForm}
                className="sm:col-span-1 bg-amber-600 hover:bg-amber-500 text-white rounded-lg px-2 py-1.5 font-bold cursor-pointer"
              >
                +
              </button>
              {newFieldType === 'select' && (
                <input
                  type="text"
                  value={newFieldOptionsText}
                  onChange={(e) => setNewFieldOptionsText(e.target.value)}
                  placeholder="خيارات القائمة مفصولة بفاصلة (مثال: درجة أولى، درجة ثانية)"
                  className="sm:col-span-12 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                />
              )}
            </div>
          </div>

          {/* Dynamic Documents Builder (From Master Document Catalog + Inline New Doc) */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                <FileText className="w-4 h-4" />
                <span>المستندات المطلوبة ديناميكياً لهذه الشخصية ({docsInput.length})</span>
              </span>
              <span className="text-[10px] text-slate-400">
                اختر من كتالوج المستندات أو أضف مستنداً جديداً — ما تحدده هنا يظهر فقط عند اختيار هذه الشخصية
              </span>
            </div>

            {/* Pick from Master Document Catalog */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
              <div className="text-[11px] font-bold text-cyan-300">
                اختيار سريع من كتالوج المستندات بإدارة المرجع:
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
                {effectiveDocumentsCatalog.map((catDoc) => {
                  const keyLower = catDoc.dedupKey.trim().toLowerCase();
                  const isAttached = docsInput.some(
                    (d) =>
                      d.dedupKey.trim().toLowerCase() === keyLower || d.masterDocId === catDoc.id
                  );
                  return (
                    <button
                      key={catDoc.id}
                      type="button"
                      onClick={() => toggleCatalogDocForRole(catDoc)}
                      className={`text-right px-2.5 py-2 rounded-lg border text-[11px] flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isAttached
                          ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200 font-bold'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span className="truncate">{catDoc.label}</span>
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                          isAttached
                            ? 'bg-emerald-500 text-slate-950'
                            : 'border border-slate-600 bg-slate-950'
                        }`}
                      >
                        {isAttached && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {docsInput.length > 0 && (
              <div className="space-y-1.5">
                {docsInput.map((d) => (
                  <div
                    key={d.id}
                    className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-white">{d.label}</span>
                        <span className="text-[10px] font-mono text-emerald-300">
                          {d.dedupKey}
                        </span>
                      </div>
                      {d.description && (
                        <div className="text-[10px] text-slate-400">{d.description}</div>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0 text-[10px]">
                      <button
                        type="button"
                        onClick={() =>
                          setDocsInput((prev) =>
                            prev.map((x) => (x.id === d.id ? { ...x, required: !x.required } : x))
                          )
                        }
                        className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                          d.required
                            ? 'bg-rose-950/60 text-rose-300 border border-rose-500/40'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {d.required ? 'إجباري' : 'اختياري'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDocsInput((prev) =>
                            prev.map((x) =>
                              x.id === d.id
                                ? { ...x, requiresDocNumber: !x.requiresDocNumber }
                                : x
                            )
                          )
                        }
                        className={`px-2 py-0.5 rounded cursor-pointer ${
                          d.requiresDocNumber
                            ? 'bg-cyan-950/60 text-cyan-300 border border-cyan-500/40'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        رقم مستند
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDocsInput((prev) =>
                            prev.map((x) =>
                              x.id === d.id
                                ? { ...x, requiresExpiryDate: !x.requiresExpiryDate }
                                : x
                            )
                          )
                        }
                        className={`px-2 py-0.5 rounded cursor-pointer ${
                          d.requiresExpiryDate
                            ? 'bg-amber-950/60 text-amber-300 border border-amber-500/40'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        انتهاء
                      </button>
                      <button
                        type="button"
                        onClick={() => setDocsInput((prev) => prev.filter((x) => x.id !== d.id))}
                        className="text-rose-400 hover:text-rose-300 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-slate-800">
              <input
                type="text"
                value={newDocLabel}
                onChange={(e) => setNewDocLabel(e.target.value)}
                placeholder="عنوان المستند / الصورة المطلوبة *"
                className="sm:col-span-4 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
              />
              <select
                value={newDocType}
                onChange={(e) => {
                  const val = e.target.value as PartnerOnboardingDocDef['docType'];
                  setNewDocType(val);
                  const preset = DOC_TYPE_OPTIONS.find((o) => o.docType === val);
                  if (preset) setNewDocDedupKey(preset.defaultDedupKey);
                }}
                className="sm:col-span-4 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-white text-xs"
              >
                {DOC_TYPE_OPTIONS.map((o) => (
                  <option key={o.docType} value={o.docType}>
                    {o.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newDocDedupKey}
                onChange={(e) => setNewDocDedupKey(e.target.value)}
                placeholder="مفتاح منع التكرار (مثال: national_id)"
                dir="ltr"
                className="sm:col-span-3 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs font-mono"
              />
              <button
                type="button"
                onClick={handleAddDocToForm}
                className="sm:col-span-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg px-2 py-1.5 font-bold cursor-pointer"
              >
                +
              </button>
              <input
                type="text"
                value={newDocDesc}
                onChange={(e) => setNewDocDesc(e.target.value)}
                placeholder="توضيح للشريك حول الصورة المطلوبة (اختياري)"
                className="sm:col-span-6 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
              />
              <div className="sm:col-span-6 flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newDocRequired}
                    onChange={(e) => setNewDocRequired(e.target.checked)}
                  />
                  <span>مستند إجباري</span>
                </label>
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newDocReqNumber}
                    onChange={(e) => setNewDocReqNumber(e.target.checked)}
                  />
                  <span>رقم المستند</span>
                </label>
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newDocReqExpiry}
                    onChange={(e) => setNewDocReqExpiry(e.target.checked)}
                  />
                  <span>تاريخ الانتهاء</span>
                </label>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="zanoza-accent-btn px-5 py-2 rounded-xl font-bold cursor-pointer flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{editingId ? 'حفظ تعديلات الشخصية' : 'حفظ الشخصية في إدارة المرجع'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Existing Dynamic Partner Roles List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {partnerRoleTypes.map((role) => (
          <div
            key={role.id}
            className={`bg-slate-950 border rounded-2xl p-4 space-y-3 transition-colors ${
              role.isActive ? 'border-slate-800' : 'border-slate-800/40 opacity-65'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-bold text-white">{role.name}</h4>
                  <span className="text-[10px] font-semibold text-cyan-300">
                    {SCOPE_LABELS[role.categoryScope]}
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{role.description}</p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onUpdatePartnerRoleType(role.id, { isActive: !role.isActive })}
                  className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                    role.isActive
                      ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-700/40'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {role.isActive ? 'مفعّل بالبوابة' : 'مخفي'}
                </button>
                <button
                  type="button"
                  onClick={() => openEditForm(role)}
                  className="p-1.5 text-slate-400 hover:text-cyan-300 cursor-pointer"
                  title="تعديل الصفة والحقول والمستندات"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeletePartnerRoleType(role.id);
                    onNotify?.(`تم حذف صفة «${role.name}»`);
                  }}
                  className="p-1.5 text-slate-400 hover:text-rose-400 cursor-pointer"
                  title="حذف"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Summary of Conditional Requirements */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-800/80 text-[11px]">
              <div className="bg-slate-900/70 rounded-xl p-2.5 space-y-1">
                <div className="text-amber-300 font-bold">
                  الحقول المطلوبة ({role.onboardingFields?.length || 0})
                </div>
                {(role.onboardingFields || []).length === 0 ? (
                  <div className="text-slate-500">لا توجد حقول إضافية</div>
                ) : (
                  role.onboardingFields.map((f) => (
                    <div key={f.id} className="text-slate-300 truncate">
                      • {f.label} {f.required ? '*' : ''}
                    </div>
                  ))
                )}
              </div>

              <div className="bg-slate-900/70 rounded-xl p-2.5 space-y-1">
                <div className="text-emerald-300 font-bold">
                  مستندات التوثيق ({role.requiredDocuments?.length || 0})
                </div>
                {(role.requiredDocuments || []).length === 0 ? (
                  <div className="text-slate-500">لا توجد مستندات</div>
                ) : (
                  role.requiredDocuments.map((d) => (
                    <div key={d.id} className="text-slate-300 truncate">
                      • {d.label} <span className="text-[10px] text-slate-500 font-mono">({d.dedupKey})</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
