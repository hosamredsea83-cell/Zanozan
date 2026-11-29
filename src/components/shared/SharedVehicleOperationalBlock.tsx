import React from 'react';
import { Navigation, Snowflake } from 'lucide-react';
import type {
  CityRecord,
  CountryRecord,
  MeetingPointRecord
} from '../../types/masterReference';
import { ReferenceSelectWithAdd } from './ReferenceSelectWithAdd';

export interface SharedVehicleOperationalBlockProps {
  country: string;
  city: string;
  zone: string;
  driverName: string;
  driverPhone: string;
  hasAC: boolean;
  hasGPS: boolean;
  onChangeCountry: (countryName: string, resetCity?: string) => void;
  onChangeCity: (cityName: string) => void;
  onChangeZone: (zoneName: string) => void;
  onChangeDriverName: (name: string) => void;
  onChangeDriverPhone: (phone: string) => void;
  onChangeHasAC: (checked: boolean) => void;
  onChangeHasGPS: (checked: boolean) => void;
  countriesRef?: CountryRecord[];
  citiesRef?: CityRecord[];
  meetingPointsRef?: MeetingPointRecord[];
  onCreateCountryRef?: (input: { name: string; code?: string }) => CountryRecord;
  onCreateCityRef?: (input: { countryId: string; name: string }) => CityRecord;
  onCreateMeetingPointRef?: (input: {
    countryId?: string;
    cityId: string;
    name: string;
    pointType?: 'meeting_point' | 'site' | 'both';
  }) => MeetingPointRecord;
  extraDriverSlot?: React.ReactNode;
  className?: string;
}

/**
 * بلوك البيانات التشغيلية والموقع الجغرافي لوسيلة النقل (الدولة / المدينة / نقطة الالتقاء / السائق / التكييف و GPS).
 * مرجع موحد داخل مجلد الشير لتجنب تكرار الحقول بين صفحة التسجيل وإدارة اللوجستيات وبوابة الشريك.
 */
export const SharedVehicleOperationalBlock: React.FC<SharedVehicleOperationalBlockProps> = ({
  country,
  city,
  zone,
  driverName,
  driverPhone,
  hasAC,
  hasGPS,
  onChangeCountry,
  onChangeCity,
  onChangeZone,
  onChangeDriverName,
  onChangeDriverPhone,
  onChangeHasAC,
  onChangeHasGPS,
  countriesRef = [],
  citiesRef = [],
  meetingPointsRef = [],
  onCreateCountryRef,
  onCreateCityRef,
  onCreateMeetingPointRef,
  extraDriverSlot,
  className = ''
}) => {
  const resolvedCountry =
    countriesRef.find((c) => c.name === country) || countriesRef[0] || null;
  const availableCities = resolvedCountry
    ? citiesRef.filter((ct) => ct.countryId === resolvedCountry.id)
    : citiesRef;
  const resolvedCity =
    availableCities.find((ct) => ct.name === city) ||
    citiesRef.find((ct) => ct.name === city) ||
    null;
  const availableMeetingPoints = resolvedCity
    ? meetingPointsRef.filter((mp) => mp.cityId === resolvedCity.id)
    : meetingPointsRef;
  const resolvedPoint =
    availableMeetingPoints.find((mp) => mp.name === zone) || null;

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        <ReferenceSelectWithAdd
          label="الدولة"
          value={resolvedCountry?.id || country}
          options={countriesRef.map((c) => ({ id: c.id, label: c.name }))}
          placeholder="-- اختر الدولة --"
          addLabel="إضافة دولة جديدة"
          addInputPlaceholder="اسم الدولة الجديدة..."
          legacyFallbackLabel={country}
          selectClassName="rounded-lg"
          onChange={(cntId) => {
            const cnt = countriesRef.find((c) => c.id === cntId);
            const nextCountryName = cnt ? cnt.name : cntId;
            const nextCities = cnt
              ? citiesRef.filter((ct) => ct.countryId === cnt.id)
              : [];
            onChangeCountry(nextCountryName, nextCities[0]?.name || '');
          }}
          onAddNew={(newName) => {
            if (!onCreateCountryRef) {
              onChangeCountry(newName, '');
              return;
            }
            const created = onCreateCountryRef({ name: newName });
            onChangeCountry(created.name, '');
          }}
        />

        <ReferenceSelectWithAdd
          label="المدينة"
          value={resolvedCity?.id || city}
          options={availableCities.map((ct) => ({ id: ct.id, label: ct.name }))}
          placeholder="-- اختر المدينة --"
          addLabel="إضافة مدينة جديدة"
          addInputPlaceholder="مثال: الغردقة، دهب، العلمين..."
          legacyFallbackLabel={city}
          selectClassName="rounded-lg"
          onChange={(ctId) => {
            const ct = availableCities.find((x) => x.id === ctId);
            onChangeCity(ct ? ct.name : ctId);
          }}
          onAddNew={(newName) => {
            if (!onCreateCityRef) {
              onChangeCity(newName);
              return;
            }
            const targetCountryId =
              resolvedCountry?.id || countriesRef[0]?.id || 'cnt-eg';
            const created = onCreateCityRef({
              countryId: targetCountryId,
              name: newName
            });
            onChangeCity(created.name);
          }}
        />

        <ReferenceSelectWithAdd
          label="نقطة الالتقاء / نطاق التغطية"
          value={resolvedPoint?.id || zone}
          options={availableMeetingPoints.map((mp) => ({
            id: mp.id,
            label: mp.name
          }))}
          placeholder="-- اختر نقطة الالتقاء --"
          addLabel="إضافة نقطة التقاء جديدة"
          addInputPlaceholder="مثال: مطار الغردقة الدولي، سهل حشيش..."
          legacyFallbackLabel={zone}
          selectClassName="rounded-lg"
          onChange={(mpId) => {
            const mp = availableMeetingPoints.find((x) => x.id === mpId);
            onChangeZone(mp ? mp.name : mpId);
          }}
          onAddNew={(newName) => {
            if (!onCreateMeetingPointRef) {
              onChangeZone(newName);
              return;
            }
            const targetCityId =
              resolvedCity?.id ||
              availableCities[0]?.id ||
              citiesRef[0]?.id ||
              'cty-hrg';
            const created = onCreateMeetingPointRef({
              countryId: resolvedCountry?.id,
              cityId: targetCityId,
              name: newName,
              pointType: 'both'
            });
            onChangeZone(created.name);
          }}
        />

        {extraDriverSlot}

        <div>
          <label className="text-[10px] text-slate-300 font-semibold block mb-1">
            اسم السائق / القبطان المسؤول
          </label>
          <input
            type="text"
            value={driverName}
            onChange={(e) => onChangeDriverName(e.target.value)}
            placeholder="مثال: كابتن محمود السيد"
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white"
          />
        </div>

        <div>
          <label className="text-[10px] text-slate-300 font-semibold block mb-1">
            رقم هاتف السائق
          </label>
          <input
            type="text"
            dir="ltr"
            value={driverPhone}
            onChange={(e) => onChangeDriverPhone(e.target.value)}
            placeholder="+2010..."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white font-mono"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 pt-1">
        <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={hasAC}
            onChange={(e) => onChangeHasAC(e.target.checked)}
            className="rounded border-slate-700 bg-slate-950 text-cyan-500"
          />
          <Snowflake className="w-3.5 h-3.5 text-cyan-400" />
          <span>تكييف مركزي متاح</span>
        </label>

        <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={hasGPS}
            onChange={(e) => onChangeHasGPS(e.target.checked)}
            className="rounded border-slate-700 bg-slate-950 text-cyan-500"
          />
          <Navigation className="w-3.5 h-3.5 text-emerald-400" />
          <span>تتبع GPS ومراقبة المسار</span>
        </label>
      </div>
    </div>
  );
};
