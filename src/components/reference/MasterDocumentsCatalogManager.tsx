import React, { useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  FileText,
  Plus,
  ShieldCheck,
  Trash2,
  X
} from 'lucide-react';
import type {
  MasterDocumentRefItem,
  PartnerOnboardingDocDef
} from '../../types/masterReference';

interface MasterDocumentsCatalogManagerProps {
  masterDocumentsCatalog: MasterDocumentRefItem[];
  onCreateMasterDocument: (input: {
    label: string;
    docType: PartnerOnboardingDocDef['docType'];
    dedupKey?: string;
    description?: string;
    defaultRequired?: boolean;
    requiresDocNumber?: boolean;
    requiresExpiryDate?: boolean;
  }) => MasterDocumentRefItem;
  onUpdateMasterDocument: (id: string, patch: Partial<MasterDocumentRefItem>) => void;
  onDeleteMasterDocument: (id: string) => void;
  onNotify?: (msg: string) => void;
}

const DOC_TYPE_LABELS: Record<PartnerOnboardingDocDef['docType'], string> = {
  national_id: 'بطاقة هوية / جواز سفر',
  commercial_register: 'سجل تجاري / ترخيص منشأة',
  driver_license: 'رخصة قيادة',
  vehicle_license: 'رخصة سيارة',
  equipment_permit: 'تصريح / شهادة معدة أو غوص',
  insurance: 'وثيقة تأمين',
  technical_inspection: 'شهادة فحص فني',
  other: 'مستند / تصريح / صورة إضافية'
};

export const MasterDocumentsCatalogManager: React.FC<MasterDocumentsCatalogManagerProps> = ({
  masterDocumentsCatalog,
  onCreateMasterDocument,
  onUpdateMasterDocument,
  onDeleteMasterDocument,
  onNotify
}) => {
  const [label, setLabel] = useState('');
  const [docType, setDocType] = useState<PartnerOnboardingDocDef['docType']>('other');
  const [dedupKey, setDedupKey] = useState('');
  const [description, setDescription] = useState('');
  const [defaultRequired, setDefaultRequired] = useState(true);
  const [requiresDocNumber, setRequiresDocNumber] = useState(true);
  const [requiresExpiryDate, setRequiresExpiryDate] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editDocType, setEditDocType] = useState<PartnerOnboardingDocDef['docType']>('other');
  const [editDesc, setEditDesc] = useState('');
  const [editRequired, setEditRequired] = useState(true);
  const [editReqNumber, setEditReqNumber] = useState(true);
  const [editReqExpiry, setEditReqExpiry] = useState(false);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;
    const created = onCreateMasterDocument({
      label: label.trim(),
      docType,
      dedupKey: dedupKey.trim() || undefined,
      description: description.trim() || undefined,
      defaultRequired,
      requiresDocNumber,
      requiresExpiryDate
    });
    setLabel('');
    setDedupKey('');
    setDescription('');
    onNotify?.(`✓ تمت إضافة المستند «${created.label}» إلى إدارة المرجع`);
  };

  const startEdit = (doc: MasterDocumentRefItem) => {
    setEditingId(doc.id);
    setEditLabel(doc.label);
    setEditDocType(doc.docType);
    setEditDesc(doc.description || '');
    setEditRequired(doc.defaultRequired);
    setEditReqNumber(doc.requiresDocNumber);
    setEditReqExpiry(doc.requiresExpiryDate);
  };

  const handleSaveEdit = (id: string) => {
    if (!editLabel.trim()) return;
    onUpdateMasterDocument(id, {
      label: editLabel.trim(),
      docType: editDocType,
      description: editDesc.trim() || undefined,
      defaultRequired: editRequired,
      requiresDocNumber: editReqNumber,
      requiresExpiryDate: editReqExpiry
    });
    setEditingId(null);
    onNotify?.('✓ تم تحديث بيانات المستند في إدارة المرجع');
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-400" />
            <span>كتالوج المستندات المطلوبة ديناميكياً (Documents Catalog)</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            أضف أي مستند أو ترخيص مطلوب للتوثيق هنا (مثل ترخيص البازار، البطاقة الضريبية، السجل التجاري...)، ثم اربطه بأي شخصية مشترك ليظهر تلقائياً عند تسجيله.
          </p>
        </div>
        <span className="text-xs font-mono text-emerald-300 bg-emerald-950/50 border border-emerald-700/40 px-3 py-1.5 rounded-xl shrink-0">
          {masterDocumentsCatalog.length} مستند مرجعي
        </span>
      </div>

      {/* Add Document Form */}
      <form
        onSubmit={handleCreate}
        className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3 text-xs"
      >
        <div className="font-bold text-cyan-300 flex items-center gap-1.5">
          <Plus className="w-4 h-4" />
          <span>إضافة مستند مرجعي جديد للقائمة</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <input
            type="text"
            required
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="اسم المستند المطلوب (مثال: ترخيص مزاولة نشاط بازار سياحي) *"
            className="md:col-span-5 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
          />
          <select
            value={docType}
            onChange={(e) => setDocType(e.target.value as PartnerOnboardingDocDef['docType'])}
            className="md:col-span-4 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-white"
          >
            {Object.entries(DOC_TYPE_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>
          <input
            type="text"
            dir="ltr"
            value={dedupKey}
            onChange={(e) => setDedupKey(e.target.value)}
            placeholder="مفتاح التوحيد (اختياري، مثل bazaar_license)"
            className="md:col-span-3 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-white font-mono"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="وصف وتوضيح للمشترك حول هذا المستند (اختياري)"
            className="md:col-span-6 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
          />
          <div className="md:col-span-4 flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={defaultRequired}
                onChange={(e) => setDefaultRequired(e.target.checked)}
              />
              <span>إجباري افتراضياً</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={requiresDocNumber}
                onChange={(e) => setRequiresDocNumber(e.target.checked)}
              />
              <span>يطلب رقم</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={requiresExpiryDate}
                onChange={(e) => setRequiresExpiryDate(e.target.checked)}
              />
              <span>تاريخ انتهاء</span>
            </label>
          </div>
          <button
            type="submit"
            className="md:col-span-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg px-3 py-2 font-bold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة</span>
          </button>
        </div>
      </form>

      {/* Documents List (Single unified table/list) */}
      <div className="divide-y divide-slate-800 border border-slate-800 rounded-xl bg-slate-950 overflow-hidden">
        {masterDocumentsCatalog.map((doc) => (
          <div key={doc.id} className="p-3.5 text-xs">
            {editingId === doc.id ? (
              <div className="space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={editLabel}
                    onChange={(e) => setEditLabel(e.target.value)}
                    className="bg-slate-900 border border-cyan-500/50 rounded-lg px-3 py-1.5 text-white"
                  />
                  <select
                    value={editDocType}
                    onChange={(e) =>
                      setEditDocType(e.target.value as PartnerOnboardingDocDef['docType'])
                    }
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                  >
                    {Object.entries(DOC_TYPE_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  placeholder="الوصف..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
                    <label className="flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editRequired}
                        onChange={(e) => setEditRequired(e.target.checked)}
                      />
                      <span>إجباري</span>
                    </label>
                    <label className="flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editReqNumber}
                        onChange={(e) => setEditReqNumber(e.target.checked)}
                      />
                      <span>يطلب رقم</span>
                    </label>
                    <label className="flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editReqExpiry}
                        onChange={(e) => setEditReqExpiry(e.target.checked)}
                      />
                      <span>تاريخ انتهاء</span>
                    </label>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSaveEdit(doc.id)}
                      className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>حفظ</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <ShieldCheck
                      className={`w-4 h-4 shrink-0 ${
                        doc.isActive ? 'text-emerald-400' : 'text-slate-500'
                      }`}
                    />
                    <span
                      className={`font-bold ${
                        doc.isActive ? 'text-white' : 'text-slate-500 line-through'
                      }`}
                    >
                      {doc.label}
                    </span>
                    <span className="text-[10px] font-mono text-cyan-300">{doc.dedupKey}</span>
                    <span className="text-[10px] text-slate-400">
                      · {DOC_TYPE_LABELS[doc.docType]}
                      {doc.defaultRequired ? ' · إجباري' : ' · اختياري'}
                      {doc.requiresDocNumber ? ' · رقم' : ''}
                      {doc.requiresExpiryDate ? ' · انتهاء' : ''}
                    </span>
                  </div>
                  {doc.description && (
                    <p className="text-[11px] text-slate-400 pr-6">{doc.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onUpdateMasterDocument(doc.id, { isActive: !doc.isActive })}
                    className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                      doc.isActive
                        ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-700/40'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {doc.isActive ? 'مفعّل' : 'معطّل'}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(doc)}
                    className="p-1.5 text-slate-400 hover:text-cyan-300 cursor-pointer"
                    title="تعديل"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteMasterDocument(doc.id);
                      onNotify?.(`تم حذف المستند «${doc.label}»`);
                    }}
                    className="p-1.5 text-slate-400 hover:text-rose-400 cursor-pointer"
                    title="حذف"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
