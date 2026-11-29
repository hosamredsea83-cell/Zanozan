import React, { useEffect, useState } from 'react';
import { Car, PlusCircle, Save, Wrench, X } from 'lucide-react';
import type { AppUser } from '../../types/auth';
import type {
  EquipmentItem,
  EquipmentStatus,
  EquipmentTypeDefinition
} from '../../types/equipment';
import { EMPTY_EXTERNAL_EQUIPMENT_FEE_TIER } from '../../types/equipment';
import {
  LOGISTICS_CATEGORY_LABELS,
  LogisticsVehicle,
  LogisticsVehicleCategory,
  LogisticsVehicleStatus
} from '../../types/logistics';
import { DeviceFilePickerButton, SharedBilingualNameDescBlock } from '../shared';

interface PartnerAssetFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: AppUser;
  defaultAssetKind: 'vehicle' | 'equipment';
  editingVehicle: LogisticsVehicle | null;
  editingEquipment: EquipmentItem | null;
  equipmentTypes: EquipmentTypeDefinition[];
  onSaveVehicle: (vehicle: LogisticsVehicle, isNew: boolean) => void;
  onSaveEquipment: (equipment: EquipmentItem, isNew: boolean) => void;
}

export const PartnerAssetFormModal: React.FC<PartnerAssetFormModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  defaultAssetKind,
  editingVehicle,
  editingEquipment,
  equipmentTypes,
  onSaveVehicle,
  onSaveEquipment
}) => {
  const isEditing = Boolean(editingVehicle || editingEquipment);
  const [assetKind, setAssetKind] = useState<'vehicle' | 'equipment'>(defaultAssetKind);

  // Vehicle state
  const [vehName, setVehName] = useState('');
  const [vehPlate, setVehPlate] = useState('');
  const [vehCategory, setVehCategory] = useState<LogisticsVehicleCategory>('hiace_van');
  const [vehModelYear, setVehModelYear] = useState(String(new Date().getFullYear()));
  const [vehCity, setVehCity] = useState('الغردقة');
  const [vehZone, setVehZone] = useState('الممشى السياحي والمارينا');
  const [vehCapacity, setVehCapacity] = useState(10);
  const [vehDriverName, setVehDriverName] = useState('');
  const [vehDriverPhone, setVehDriverPhone] = useState('');
  const [vehPriceEGP, setVehPriceEGP] = useState(450);
  const [vehPriceEUR, setVehPriceEUR] = useState(9);
  const [vehHasAC, setVehHasAC] = useState(true);
  const [vehHasGPS, setVehHasGPS] = useState(true);
  const [vehStatus, setVehStatus] = useState<LogisticsVehicleStatus>('available');
  const [vehNotes, setVehNotes] = useState('');
  const [vehPhotoUrl, setVehPhotoUrl] = useState('');

  // Equipment state
  const [eqName, setEqName] = useState('');
  const [eqSerialNo, setEqSerialNo] = useState('');
  const [eqTypeId, setEqTypeId] = useState('');
  const [eqModelYear, setEqModelYear] = useState(String(new Date().getFullYear()));
  const [eqCapacityLabel, setEqCapacityLabel] = useState('');
  const [eqStatus, setEqStatus] = useState<EquipmentStatus>('available');
  const [eqDescription, setEqDescription] = useState('');
  const [eqAdultEGP, setEqAdultEGP] = useState(0);
  const [eqChildEGP, setEqChildEGP] = useState(0);
  const [eqInfantEGP, setEqInfantEGP] = useState(0);
  const [eqAdultEUR, setEqAdultEUR] = useState(0);
  const [eqChildEUR, setEqChildEUR] = useState(0);
  const [eqInfantEUR, setEqInfantEUR] = useState(0);
  const [eqPhotoUrl, setEqPhotoUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    if (editingVehicle) {
      setAssetKind('vehicle');
      setVehName(editingVehicle.name);
      setVehPlate(editingVehicle.plateOrCode);
      setVehCategory(editingVehicle.category);
      setVehModelYear(editingVehicle.modelYear || String(new Date().getFullYear()));
      setVehCity(editingVehicle.city);
      setVehZone(editingVehicle.zone);
      setVehCapacity(editingVehicle.passengerCapacity);
      setVehDriverName(editingVehicle.driverName);
      setVehDriverPhone(editingVehicle.driverPhone);
      setVehPriceEGP(editingVehicle.pricePerTripEGP);
      setVehPriceEUR(editingVehicle.pricePerTripEUR);
      setVehHasAC(editingVehicle.hasAC);
      setVehHasGPS(editingVehicle.hasGPS);
      setVehStatus(editingVehicle.status);
      setVehNotes(editingVehicle.notes);
      setVehPhotoUrl(editingVehicle.media[0]?.url || '');
    } else if (editingEquipment) {
      setAssetKind('equipment');
      setEqName(editingEquipment.name);
      setEqSerialNo(editingEquipment.operationalData.serialOrRegistrationNo || '');
      setEqTypeId(editingEquipment.typeId || equipmentTypes[0]?.id || '');
      setEqModelYear(editingEquipment.operationalData.modelYear || String(new Date().getFullYear()));
      setEqCapacityLabel(editingEquipment.operationalData.capacityOrUnitLabel || '');
      setEqStatus(editingEquipment.status);
      setEqDescription(editingEquipment.description);
      const fee = editingEquipment.externalFeeTier || EMPTY_EXTERNAL_EQUIPMENT_FEE_TIER;
      setEqAdultEGP(fee.adultEGP);
      setEqChildEGP(fee.childEGP);
      setEqInfantEGP(fee.infantEGP);
      setEqAdultEUR(fee.adultEUR);
      setEqChildEUR(fee.childEUR);
      setEqInfantEUR(fee.infantEUR);
      setEqPhotoUrl(editingEquipment.media[0]?.url || '');
    } else {
      setAssetKind(defaultAssetKind);
      setVehName('');
      setVehPlate('');
      setVehCategory('hiace_van');
      setVehModelYear(String(new Date().getFullYear()));
      setVehCity('الغردقة');
      setVehZone('الممشى السياحي والمارينا');
      setVehCapacity(10);
      setVehDriverName(currentUser.name);
      setVehDriverPhone(currentUser.phone);
      setVehPriceEGP(450);
      setVehPriceEUR(9);
      setVehHasAC(true);
      setVehHasGPS(true);
      setVehStatus('available');
      setVehNotes('');
      setVehPhotoUrl('');

      setEqName('');
      setEqSerialNo('');
      setEqTypeId(equipmentTypes[0]?.id || '');
      setEqModelYear(String(new Date().getFullYear()));
      setEqCapacityLabel('');
      setEqStatus('available');
      setEqDescription('');
      setEqAdultEGP(0);
      setEqChildEGP(0);
      setEqInfantEGP(0);
      setEqAdultEUR(0);
      setEqChildEUR(0);
      setEqInfantEUR(0);
      setEqPhotoUrl('');
    }
  }, [isOpen, defaultAssetKind, editingVehicle, editingEquipment, currentUser, equipmentTypes]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const today = new Date().toISOString().split('T')[0];

    if (assetKind === 'vehicle') {
      if (!vehName.trim()) {
        setFormError('يرجى إدخال اسم السيارة أو وسيلة التنقل.');
        return;
      }
      if (!vehPlate.trim()) {
        setFormError('يرجى إدخال رقم السيارة / رقم اللوحة.');
        return;
      }
      const nextVehicle: LogisticsVehicle = editingVehicle
        ? {
            ...editingVehicle,
            name: vehName.trim(),
            plateOrCode: vehPlate.trim(),
            category: vehCategory,
            modelYear: vehModelYear.trim(),
            city: vehCity.trim() || 'الغردقة',
            zone: vehZone.trim() || 'عام',
            passengerCapacity: Math.max(1, Number(vehCapacity) || 4),
            driverName: vehDriverName.trim() || currentUser.name,
            driverPhone: vehDriverPhone.trim() || currentUser.phone,
            pricePerTripEGP: Math.max(0, Number(vehPriceEGP) || 0),
            pricePerTripEUR: Math.max(0, Number(vehPriceEUR) || 0),
            hasAC: vehHasAC,
            hasGPS: vehHasGPS,
            status: vehStatus,
            notes: vehNotes.trim(),
            translations: editingVehicle.translations,
            media: vehPhotoUrl
              ? [
                  {
                    id: editingVehicle.media[0]?.id || `vmedia-${Date.now()}`,
                    url: vehPhotoUrl,
                    name: vehName.trim(),
                    isCover: true
                  }
                ]
              : editingVehicle.media,
            updatedAt: today
          }
        : {
            id: `VEH-${Date.now().toString(36).toUpperCase()}`,
            ownerId: currentUser.id,
            ownerName: currentUser.name,
            ownerCompanyName: currentUser.companyName,
            name: vehName.trim(),
            category: vehCategory,
            plateOrCode: vehPlate.trim(),
            modelYear: vehModelYear.trim(),
            city: vehCity.trim() || 'الغردقة',
            zone: vehZone.trim() || 'عام',
            passengerCapacity: Math.max(1, Number(vehCapacity) || 4),
            driverName: vehDriverName.trim() || currentUser.name,
            driverPhone: vehDriverPhone.trim() || currentUser.phone,
            ownershipType: 'owned',
            pricePerTripEGP: Math.max(0, Number(vehPriceEGP) || 0),
            pricePerTripEUR: Math.max(0, Number(vehPriceEUR) || 0),
            status: vehStatus,
            hasAC: vehHasAC,
            hasGPS: vehHasGPS,
            notes: vehNotes.trim(),
            media: vehPhotoUrl
              ? [
                  {
                    id: `vmedia-${Date.now()}`,
                    url: vehPhotoUrl,
                    name: vehName.trim(),
                    isCover: true
                  }
                ]
              : [],
            createdAt: today,
            updatedAt: today
          };
      onSaveVehicle(nextVehicle, !editingVehicle);
      onClose();
      return;
    }

    // Equipment save
    if (!eqName.trim()) {
      setFormError('يرجى إدخال اسم المعدة.');
      return;
    }
    if (!eqSerialNo.trim()) {
      setFormError('يرجى إدخال رقم المعدة / رقم الترخيص أو التسجيل.');
      return;
    }
    const matchedType = equipmentTypes.find((t) => t.id === eqTypeId) || equipmentTypes[0];
    const nextFeeTier = {
      adultEGP: Math.max(0, Number(eqAdultEGP) || 0),
      childEGP: Math.max(0, Number(eqChildEGP) || 0),
      infantEGP: Math.max(0, Number(eqInfantEGP) || 0),
      privateEGP: editingEquipment?.externalFeeTier?.privateEGP || 0,
      adultEUR: Math.max(0, Number(eqAdultEUR) || 0),
      childEUR: Math.max(0, Number(eqChildEUR) || 0),
      infantEUR: Math.max(0, Number(eqInfantEUR) || 0),
      privateEUR: editingEquipment?.externalFeeTier?.privateEUR || 0
    };

    const nextEquipment: EquipmentItem = editingEquipment
      ? {
          ...editingEquipment,
          name: eqName.trim(),
          typeId: matchedType?.id || editingEquipment.typeId,
          classification: matchedType?.category || matchedType?.name || editingEquipment.classification,
          description: eqDescription.trim(),
          translations: editingEquipment.translations,
          status: eqStatus,
          externalFeeTier: nextFeeTier,
          operationalData: {
            ...editingEquipment.operationalData,
            serialOrRegistrationNo: eqSerialNo.trim(),
            modelYear: eqModelYear.trim(),
            capacityOrUnitLabel: eqCapacityLabel.trim()
          },
          media: eqPhotoUrl
            ? [
                {
                  id: editingEquipment.media[0]?.id || `eqmedia-${Date.now()}`,
                  url: eqPhotoUrl,
                  title: eqName.trim(),
                  type: 'image',
                  isCover: true,
                  isPublicForClient: true
                }
              ]
            : editingEquipment.media,
          updatedAt: today
        }
      : {
          id: `EQ-${Date.now().toString(36).toUpperCase()}`,
          ownerId: currentUser.id,
          ownerName: currentUser.name,
          ownerCompanyName: currentUser.companyName,
          name: eqName.trim(),
          typeId: matchedType?.id || 'eqtype-general',
          classification: matchedType?.category || matchedType?.name || 'معدات تشغيلية',
          description: eqDescription.trim(),
          media: eqPhotoUrl
            ? [
                {
                  id: `eqmedia-${Date.now()}`,
                  url: eqPhotoUrl,
                  title: eqName.trim(),
                  type: 'image',
                  isCover: true,
                  isPublicForClient: true
                }
              ]
            : [],
          operationalData: {
            serialOrRegistrationNo: eqSerialNo.trim(),
            modelYear: eqModelYear.trim(),
            capacityOrUnitLabel: eqCapacityLabel.trim(),
            maintenanceStatus: 'ready',
            lastInspectionDate: today
          },
          status: eqStatus,
          ownershipType: 'owned',
          externalFeeTier: nextFeeTier,
          dynamicSpecs: [],
          extraData: [],
          showToClientDefault: true,
          allowGeneralActivityLinking: true,
          createdAt: today,
          updatedAt: today
        };

    onSaveEquipment(nextEquipment, !editingEquipment);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        dir="rtl"
        className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 text-xs text-right"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-cyan-400" />
            <h3 className="text-base font-bold text-white">
              {isEditing
                ? editingVehicle
                  ? 'تعديل بيانات السيارة / وسيلة التنقل'
                  : 'تعديل بيانات المعدة'
                : 'إضافة وسيلة تنقل أو معدة أخرى'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!isEditing && (
          <div className="grid grid-cols-2 gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setAssetKind('vehicle')}
              className={`min-h-[40px] rounded-lg font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                assetKind === 'vehicle'
                  ? 'bg-cyan-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Car className="w-4 h-4" />
              <span>سيارة / وسيلة نقل</span>
            </button>
            <button
              type="button"
              onClick={() => setAssetKind('equipment')}
              className={`min-h-[40px] rounded-lg font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                assetKind === 'equipment'
                  ? 'bg-cyan-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Wrench className="w-4 h-4" />
              <span>معدة تشغيلية / بحرية / صحراوية</span>
            </button>
          </div>
        )}

        {formError && (
          <div className="bg-rose-950/50 border border-rose-700/50 rounded-xl px-4 py-2.5 text-rose-300 font-semibold">
            {formError}
          </div>
        )}

        {assetKind === 'vehicle' ? (
          <div className="space-y-4">
            <SharedBilingualNameDescBlock
              variant="embedded"
              title="اسم السيارة / وسيلة التنقل والوصف"
              entityNoun="وسيلة التنقل"
              nameAr={vehName}
              descriptionAr={vehNotes}
              nameArLabel="اسم السيارة / المركبة"
              descriptionArLabel="وصف وملاحظات وسيلة التنقل"
              nameArPlaceholder="مثال: تويوتا هاي إس سياحي 2025"
              descriptionArPlaceholder="مواصفات الراحة وخط السير..."
              descriptionRows={2}
              onChangeNameAr={setVehName}
              onChangeDescriptionAr={setVehNotes}
              className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">

            <div>
              <label className="text-slate-300 font-semibold block mb-1">رقم السيارة / رقم اللوحة *</label>
              <input
                type="text"
                value={vehPlate}
                onChange={(e) => setVehPlate(e.target.value)}
                placeholder="مثال: ط ر س 4821"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-cyan-300 font-mono focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-slate-300 font-semibold block mb-1">نوع وسيلة التنقل</label>
              <select
                value={vehCategory}
                onChange={(e) => setVehCategory(e.target.value as LogisticsVehicleCategory)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:border-cyan-500 focus:outline-none"
              >
                {(Object.keys(LOGISTICS_CATEGORY_LABELS) as LogisticsVehicleCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {LOGISTICS_CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-slate-300 font-semibold block mb-1">سنة الموديل</label>
              <input
                type="text"
                value={vehModelYear}
                onChange={(e) => setVehModelYear(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono tabular-nums"
              />
            </div>

            <div>
              <label className="text-slate-300 font-semibold block mb-1">المدينة</label>
              <input
                type="text"
                value={vehCity}
                onChange={(e) => setVehCity(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="text-slate-300 font-semibold block mb-1">السعة (عدد الركاب)</label>
              <input
                type="number"
                min={1}
                value={vehCapacity}
                onChange={(e) => setVehCapacity(parseInt(e.target.value, 10) || 1)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono tabular-nums"
              />
            </div>

            <div>
              <label className="text-slate-300 font-semibold block mb-1">اسم السائق المسؤول</label>
              <input
                type="text"
                value={vehDriverName}
                onChange={(e) => setVehDriverName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="text-slate-300 font-semibold block mb-1">هاتف السائق</label>
              <input
                type="text"
                value={vehDriverPhone}
                onChange={(e) => setVehDriverPhone(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="text-slate-300 font-semibold block mb-1">أجر الرحلة المرجعي (ج.م)</label>
              <input
                type="number"
                min={0}
                value={vehPriceEGP}
                onChange={(e) => setVehPriceEGP(parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-emerald-300 font-mono tabular-nums"
              />
            </div>

            <div>
              <label className="text-slate-300 font-semibold block mb-1">أجر الرحلة للأجنبي (€)</label>
              <input
                type="number"
                min={0}
                step="0.5"
                value={vehPriceEUR}
                onChange={(e) => setVehPriceEUR(parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-cyan-300 font-mono tabular-nums"
              />
            </div>

            <div className="sm:col-span-2 flex flex-wrap items-center gap-4 pt-1">
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={vehHasAC}
                  onChange={(e) => setVehHasAC(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-950 text-cyan-500"
                />
                <span>مكيفة بالكامل</span>
              </label>
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={vehHasGPS}
                  onChange={(e) => setVehHasGPS(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-950 text-cyan-500"
                />
                <span>تتبع GPS نشط</span>
              </label>
              <DeviceFilePickerButton
                label="رفع صورة المركبة"
                changeLabel="تغيير صورة المركبة"
                accept="image/*"
                previewUrl={vehPhotoUrl}
                onFileSelected={({ dataUrl }) => setVehPhotoUrl(dataUrl)}
                onClear={() => setVehPhotoUrl('')}
              />
            </div>

            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <SharedBilingualNameDescBlock
              variant="embedded"
              title="اسم المعدة والوصف"
              entityNoun="المعدة"
              nameAr={eqName}
              descriptionAr={eqDescription}
              nameArLabel="اسم المعدة"
              descriptionArLabel="وصف ومواصفات المعدة"
              nameArPlaceholder="مثال: لانش بحري سريع / بيتش باجي 400cc"
              descriptionArPlaceholder="مواصفات المعدة وتجربة العميل..."
              descriptionRows={2}
              onChangeNameAr={setEqName}
              onChangeDescriptionAr={setEqDescription}
              className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">

            <div>
              <label className="text-slate-300 font-semibold block mb-1">رقم المعدة / رقم الترخيص أو اللوحة *</label>
              <input
                type="text"
                value={eqSerialNo}
                onChange={(e) => setEqSerialNo(e.target.value)}
                placeholder="مثال: MAR-EQ-774"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-cyan-300 font-mono focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-slate-300 font-semibold block mb-1">تصنيف / نوع المعدة</label>
              <select
                value={eqTypeId}
                onChange={(e) => setEqTypeId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              >
                {equipmentTypes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-slate-300 font-semibold block mb-1">السعة / الوحدة التشغيلية</label>
              <input
                type="text"
                value={eqCapacityLabel}
                onChange={(e) => setEqCapacityLabel(e.target.value)}
                placeholder="مثال: 12 راكب أو 2 فرد"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div className="sm:col-span-2 bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2.5">
              <div className="text-[11px] font-bold text-cyan-300">
                رسوم تشغيل المعدة للأنشطة الخارجية (ج.م للمصري / € للأجنبي)
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">بالغ (ج.م)</label>
                  <input
                    type="number"
                    min={0}
                    value={eqAdultEGP}
                    onChange={(e) => setEqAdultEGP(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-white font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">طفل (ج.م)</label>
                  <input
                    type="number"
                    min={0}
                    value={eqChildEGP}
                    onChange={(e) => setEqChildEGP(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-white font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">رضيع (ج.م)</label>
                  <input
                    type="number"
                    min={0}
                    value={eqInfantEGP}
                    onChange={(e) => setEqInfantEGP(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-white font-mono tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">بالغ (€)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={eqAdultEUR}
                    onChange={(e) => setEqAdultEUR(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-cyan-300 font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">طفل (€)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={eqChildEUR}
                    onChange={(e) => setEqChildEUR(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-cyan-300 font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">رضيع (€)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={eqInfantEUR}
                    onChange={(e) => setEqInfantEUR(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-cyan-300 font-mono tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div className="sm:col-span-2 flex items-center justify-between gap-2">
              <DeviceFilePickerButton
                label="رفع صورة المعدة"
                changeLabel="تغيير صورة المعدة"
                accept="image/*"
                previewUrl={eqPhotoUrl}
                onFileSelected={({ dataUrl }) => setEqPhotoUrl(dataUrl)}
                onClear={() => setEqPhotoUrl('')}
              />
              <span className="text-[11px] text-slate-500 font-mono">موديل {eqModelYear}</span>
            </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 rounded-xl bg-slate-800 text-slate-300 font-semibold cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="submit"
            className="min-h-[40px] px-5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{isEditing ? 'حفظ التعديلات' : 'حفظ وإضافة الوسيلة'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
