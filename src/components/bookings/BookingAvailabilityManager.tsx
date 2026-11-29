import React, { useMemo, useState } from 'react';
import { Activity } from '../../types/activity';
import { TripRecord } from '../../types/trip';
import {
  CalendarPlus,
  ChevronRight,
  ChevronLeft,
  Clock,
  CheckCircle2,
  Plus,
  Trash2,
  Calendar as CalendarIcon,
  CalendarRange,
  Compass,
  Ship,
  Users,
  Eye,
  EyeOff,
  X
} from 'lucide-react';
import {
  formatDateDDMMYYYY,
  formatAvailabilitySlotDisplay,
  getBookingAvailabilityEntryKey
} from '../../utils/activityDisplayHelpers';

interface BookingAvailabilityManagerProps {
  activities: Activity[];
  trips: TripRecord[];
  onSaveActivity: (act: Activity) => Promise<Activity> | void;
  onSaveTrip: (trip: TripRecord) => Promise<TripRecord> | void;
}

const DEFAULT_TIME_SLOTS = [
  '06:00 ص',
  '07:00 ص',
  '08:00 ص',
  '09:00 ص',
  '10:00 ص',
  '11:00 ص',
  '12:00 م',
  '01:00 م',
  '02:00 م',
  '03:00 م',
  '04:00 م',
  '05:00 م',
  '06:00 م',
  '07:00 م',
  '08:00 م',
  '09:00 م'
];

const WEEKDAY_HEADERS_AR = ['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
const MONTHS_AR = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر'
];

const toIsoDate = (year: number, monthZeroBased: number, day: number) => {
  const m = String(monthZeroBased + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
};

const countDaysInclusive = (fromIso: string, toIso: string): number => {
  if (!fromIso || !toIso) return 0;
  const start = new Date(`${fromIso}T00:00:00`);
  const end = new Date(`${toIso}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return 0;
  return Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
};

type DateEntryMode = 'specific' | 'range';

interface QueuedPeriod {
  startDate: string;
  endDate: string;
}

export const BookingAvailabilityManager: React.FC<BookingAvailabilityManagerProps> = ({
  activities,
  trips,
  onSaveActivity,
  onSaveTrip
}) => {
  const targetOptions = useMemo(() => {
    const acts = activities.map((a) => ({
      key: `activity:${a.id}`,
      kind: 'activity' as const,
      id: a.id,
      label: a.name,
      city: a.location.city
    }));
    const trps = trips.map((t) => ({
      key: `trip:${t.id}`,
      kind: 'trip' as const,
      id: t.id,
      label: t.name,
      city: t.location.city
    }));
    return [...acts, ...trps];
  }, [activities, trips]);

  const [selectedKey, setSelectedKey] = useState<string>(targetOptions[0]?.key || '');
  const now = new Date();

  // Specific-date single calendar state
  const [calYear, setCalYear] = useState<number>(now.getFullYear());
  const [calMonth, setCalMonth] = useState<number>(now.getMonth());

  // Two independent calendars for From -> To range mode
  const [fromCalYear, setFromCalYear] = useState<number>(now.getFullYear());
  const [fromCalMonth, setFromCalMonth] = useState<number>(now.getMonth());
  const [toCalYear, setToCalYear] = useState<number>(now.getFullYear());
  const [toCalMonth, setToCalMonth] = useState<number>(now.getMonth());

  // Mode: specific date(s) vs from-to date range
  const [dateEntryMode, setDateEntryMode] = useState<DateEntryMode>('specific');
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [rangeFromDate, setRangeFromDate] = useState<string>('');
  const [rangeToDate, setRangeToDate] = useState<string>('');
  const [queuedPeriods, setQueuedPeriods] = useState<QueuedPeriod[]>([]);

  // Show time to client toggle
  const [showTimeToClient, setShowTimeToClient] = useState<boolean>(true);
  const [selectedHours, setSelectedHours] = useState<string[]>(['09:00 ص', '12:00 م']);
  const [customHour, setCustomHour] = useState<string>('');
  const [slotCapacity, setSlotCapacity] = useState<number>(20);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const selectedOption = targetOptions.find((o) => o.key === selectedKey) || targetOptions[0];
  const selectedEntity: Activity | TripRecord | undefined = useMemo(() => {
    if (!selectedOption) return undefined;
    if (selectedOption.kind === 'trip') {
      return trips.find((t) => t.id === selectedOption.id);
    }
    return activities.find((a) => a.id === selectedOption.id);
  }, [selectedOption, activities, trips]);

  const savedSchedule = selectedEntity?.bookingAvailabilitySlots || [];

  const isIsoSavedInSchedule = (iso: string) =>
    savedSchedule.some((s) =>
      s.endDate && s.endDate !== s.date ? iso >= s.date && iso <= s.endDate : s.date === iso
    );

  const currentRangeDays = useMemo(
    () => countDaysInclusive(rangeFromDate, rangeToDate),
    [rangeFromDate, rangeToDate]
  );

  const allPendingPeriods = useMemo<QueuedPeriod[]>(() => {
    const map = new Map<string, QueuedPeriod>();
    queuedPeriods.forEach((p) => {
      map.set(`${p.startDate}__${p.endDate}`, p);
    });
    if (rangeFromDate && rangeToDate && rangeToDate >= rangeFromDate) {
      map.set(`${rangeFromDate}__${rangeToDate}`, {
        startDate: rangeFromDate,
        endDate: rangeToDate
      });
    }
    return Array.from(map.values()).sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [queuedPeriods, rangeFromDate, rangeToDate]);

  const toggleDate = (iso: string) => {
    if (dateEntryMode !== 'specific') {
      setDateEntryMode('specific');
    }
    setSelectedDates((prev) =>
      prev.includes(iso) ? prev.filter((d) => d !== iso) : [...prev, iso].sort()
    );
  };

  const handleQueueCurrentPeriod = () => {
    if (!rangeFromDate || !rangeToDate || rangeToDate < rangeFromDate) return;
    setQueuedPeriods((prev) => {
      const exists = prev.some(
        (p) => p.startDate === rangeFromDate && p.endDate === rangeToDate
      );
      if (exists) return prev;
      return [...prev, { startDate: rangeFromDate, endDate: rangeToDate }].sort((a, b) =>
        a.startDate.localeCompare(b.startDate)
      );
    });
    setRangeFromDate('');
    setRangeToDate('');
  };

  const toggleHour = (hour: string) => {
    setSelectedHours((prev) =>
      prev.includes(hour) ? prev.filter((h) => h !== hour) : [...prev, hour]
    );
  };

  const handleAddCustomHour = () => {
    const clean = customHour.trim();
    if (!clean) return;
    if (!selectedHours.includes(clean)) {
      setSelectedHours((prev) => [...prev, clean]);
    }
    setCustomHour('');
  };

  const shiftMonth = (
    year: number,
    month: number,
    delta: -1 | 1,
    setYear: React.Dispatch<React.SetStateAction<number>>,
    setMonth: React.Dispatch<React.SetStateAction<number>>
  ) => {
    if (delta === -1) {
      if (month === 0) {
        setYear(year - 1);
        setMonth(11);
      } else {
        setMonth(month - 1);
      }
    } else {
      if (month === 11) {
        setYear(year + 1);
        setMonth(0);
      } else {
        setMonth(month + 1);
      }
    }
  };

  const handleSelectAllDaysInMonth = () => {
    setDateEntryMode('specific');
    const daysCount = new Date(calYear, calMonth + 1, 0).getDate();
    const all: string[] = [];
    for (let d = 1; d <= daysCount; d++) {
      all.push(toIsoDate(calYear, calMonth, d));
    }
    setSelectedDates((prev) => Array.from(new Set([...prev, ...all])).sort());
  };

  const handleSaveSchedule = async () => {
    if (!selectedEntity || !selectedOption) return;

    if (dateEntryMode === 'specific' && selectedDates.length === 0) {
      setToastMsg('يرجى تحديد يوم واحد على الأقل من التقويم.');
      setTimeout(() => setToastMsg(null), 2800);
      return;
    }

    if (dateEntryMode === 'range' && allPendingPeriods.length === 0) {
      setToastMsg('يرجى تحديد تاريخ البداية من التقويم الأول وتاريخ النهاية من التقويم الثاني.');
      setTimeout(() => setToastMsg(null), 3200);
      return;
    }

    if (showTimeToClient && selectedHours.length === 0) {
      setToastMsg('يرجى تحديد ساعة متاحة واحدة على الأقل أو اختيار إخفاء الساعة عن العميل.');
      setTimeout(() => setToastMsg(null), 2800);
      return;
    }

    const existingSchedule = selectedEntity.bookingAvailabilitySlots || [];
    const scheduleMap = new Map<
      string,
      {
        date: string;
        endDate?: string;
        timeSlots: string[];
        maxCapacity?: number;
        showTimeToClient?: boolean;
      }
    >();

    existingSchedule.forEach((entry) => {
      const k = getBookingAvailabilityEntryKey(entry);
      scheduleMap.set(k, {
        date: entry.date,
        endDate: entry.endDate,
        timeSlots: [...entry.timeSlots],
        maxCapacity: entry.maxCapacity,
        showTimeToClient: entry.showTimeToClient
      });
    });

    if (dateEntryMode === 'range') {
      allPendingPeriods.forEach((period) => {
        const entry = {
          date: period.startDate,
          endDate: period.endDate !== period.startDate ? period.endDate : undefined
        };
        const k = getBookingAvailabilityEntryKey(entry);
        const prev = scheduleMap.get(k);
        if (!showTimeToClient) {
          scheduleMap.set(k, {
            date: period.startDate,
            endDate: entry.endDate,
            timeSlots: [],
            maxCapacity: slotCapacity,
            showTimeToClient: false
          });
        } else {
          const mergedHours = Array.from(new Set([...(prev?.timeSlots || []), ...selectedHours]));
          scheduleMap.set(k, {
            date: period.startDate,
            endDate: entry.endDate,
            timeSlots: mergedHours,
            maxCapacity: slotCapacity,
            showTimeToClient: true
          });
        }
      });
    } else {
      selectedDates.forEach((dateIso) => {
        const prev = scheduleMap.get(dateIso);
        if (!showTimeToClient) {
          scheduleMap.set(dateIso, {
            date: dateIso,
            timeSlots: [],
            maxCapacity: slotCapacity,
            showTimeToClient: false
          });
        } else {
          const mergedHours = Array.from(new Set([...(prev?.timeSlots || []), ...selectedHours]));
          scheduleMap.set(dateIso, {
            date: dateIso,
            timeSlots: mergedHours,
            maxCapacity: slotCapacity,
            showTimeToClient: true
          });
        }
      });
    }

    const nextSchedule = Array.from(scheduleMap.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    const existingSlots = selectedEntity.slots || [];
    const nextSlots = [...existingSlots];
    if (showTimeToClient) {
      selectedHours.forEach((hr, idx) => {
        if (!nextSlots.some((s) => s.timeLabel === hr)) {
          nextSlots.push({
            id: `slot-${Date.now()}-${idx}`,
            timeLabel: hr,
            maxCapacity: slotCapacity,
            bookedCount: 0,
            availableCount: slotCapacity,
            operatingDays: ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri']
          });
        }
      });
    }

    const updatedEntity = {
      ...selectedEntity,
      bookingAvailabilitySlots: nextSchedule,
      slots: nextSlots
    };

    if (selectedOption.kind === 'trip') {
      await onSaveTrip(updatedEntity as TripRecord);
    } else {
      await onSaveActivity(updatedEntity as Activity);
    }

    const addedCount =
      dateEntryMode === 'range' ? allPendingPeriods.length : selectedDates.length;
    setToastMsg(
      dateEntryMode === 'range'
        ? `تمت إضافة ${addedCount} موعد/فترة (من وإلى) لـ «${selectedEntity.name}» بنجاح.`
        : showTimeToClient
          ? `تمت إضافة ${addedCount} يوم و ${selectedHours.length} ساعة متاحة لـ «${selectedEntity.name}» بنجاح.`
          : `تمت إضافة ${addedCount} يوم (بدون إظهار ساعة) لـ «${selectedEntity.name}» بنجاح.`
    );
    setSelectedDates([]);
    setRangeFromDate('');
    setRangeToDate('');
    setQueuedPeriods([]);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleRemoveDateSchedule = async (entryKey: string) => {
    if (!selectedEntity || !selectedOption) return;
    const nextSchedule = (selectedEntity.bookingAvailabilitySlots || []).filter(
      (s) => getBookingAvailabilityEntryKey(s) !== entryKey
    );
    const updatedEntity = {
      ...selectedEntity,
      bookingAvailabilitySlots: nextSchedule
    };
    if (selectedOption.kind === 'trip') {
      await onSaveTrip(updatedEntity as TripRecord);
    } else {
      await onSaveActivity(updatedEntity as Activity);
    }
  };

  const renderMonthCalendarGrid = (params: {
    year: number;
    month: number;
    onPrev: () => void;
    onNext: () => void;
    title: string;
    accentColor: 'cyan' | 'emerald';
    isSelected: (iso: string) => boolean;
    isInBetween?: (iso: string) => boolean;
    isDisabled?: (iso: string) => boolean;
    onSelectDate: (iso: string) => void;
  }) => {
    const daysCount = new Date(params.year, params.month + 1, 0).getDate();
    const firstJsDay = new Date(params.year, params.month, 1).getDay();
    const leadingCells = (firstJsDay + 1) % 7;

    return (
      <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
          <span
            className={`text-xs font-bold ${
              params.accentColor === 'emerald' ? 'text-emerald-300' : 'text-cyan-300'
            }`}
          >
            {params.title}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={params.onPrev}
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-bold text-white min-w-[96px] text-center">
              {MONTHS_AR[params.month]} {params.year}
            </span>
            <button
              type="button"
              onClick={params.onNext}
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400">
          {WEEKDAY_HEADERS_AR.map((dayName) => (
            <div key={dayName} className="py-1">
              {dayName}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: leadingCells }).map((_, idx) => (
            <div key={`empty-${idx}`} className="h-9 rounded-lg bg-slate-950/30" />
          ))}
          {Array.from({ length: daysCount }).map((_, idx) => {
            const dayNum = idx + 1;
            const iso = toIsoDate(params.year, params.month, dayNum);
            const picked = params.isSelected(iso);
            const between = params.isInBetween ? params.isInBetween(iso) : false;
            const disabled = params.isDisabled ? params.isDisabled(iso) : false;
            const saved = isIsoSavedInSchedule(iso);

            return (
              <button
                key={iso}
                type="button"
                disabled={disabled}
                onClick={() => params.onSelectDate(iso)}
                className={`h-9 rounded-lg border font-mono text-xs font-bold transition-all flex flex-col items-center justify-center relative ${
                  disabled
                    ? 'bg-slate-950/30 border-slate-900 text-slate-700 cursor-not-allowed'
                    : picked
                      ? params.accentColor === 'emerald'
                        ? 'bg-emerald-600 text-white border-emerald-400 shadow cursor-pointer'
                        : 'bg-cyan-600 text-white border-cyan-400 shadow cursor-pointer'
                      : between
                        ? 'bg-emerald-950/60 text-emerald-200 border-emerald-700/60 cursor-pointer'
                        : saved
                          ? 'bg-cyan-950/40 text-cyan-300 border-cyan-800/60 hover:border-cyan-400 cursor-pointer'
                          : 'bg-slate-900 text-slate-200 border-slate-800 hover:border-cyan-500/60 cursor-pointer'
                }`}
              >
                <span>{dayNum}</span>
                {saved && !picked && !between && (
                  <span className="text-[7px] text-emerald-400 font-sans leading-none">
                    مجدول
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
            <CalendarPlus className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base md:text-lg font-bold text-white">
              إدارة الحجوزات › إضافة مواعيد الحجز (موعد محدد أو من وإلى)
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              اختر النشاط أو الرحلة، ثم حدد موعداً محدداً أو فترة من وإلى عبر تقويمين (تنسيق dd-mm-yyyy)، وحدد إظهار الساعة للعميل من عدمه.
            </p>
          </div>
        </div>

        {toastMsg && (
          <div className="bg-emerald-950/80 border border-emerald-500/50 text-emerald-200 px-3.5 py-2 rounded-xl text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}
      </div>

      {/* Activity/Trip Picker */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 grid grid-cols-1 lg:grid-cols-3 gap-4 items-end">
        <div className="lg:col-span-2">
          <label className="block text-xs font-bold text-white mb-2">
            اسم النشاط أو الرحلة المطلوب جدولة مواعيده:
          </label>
          <select
            value={selectedOption?.key || ''}
            onChange={(e) => setSelectedKey(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white font-semibold focus:outline-none focus:border-cyan-500"
          >
            {targetOptions.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.kind === 'trip' ? '[رحلة] ' : '[نشاط] '}
                {opt.label} {opt.city ? `— ${opt.city}` : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-white mb-2 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-cyan-400" />
            <span>السعة المتاحة لكل موعد (مقعد):</span>
          </label>
          <input
            type="number"
            min={1}
            value={slotCapacity}
            onChange={(e) => setSlotCapacity(Math.max(1, parseInt(e.target.value, 10) || 1))}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm font-mono font-bold text-cyan-300"
          />
        </div>
      </div>

      {/* Date Entry Mode Switcher: Specific Date vs From-To Range */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="text-xs font-bold text-white">طريقة تحديد تاريخ الموعد:</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setDateEntryMode('specific')}
            className={`p-3.5 rounded-xl border text-right transition-all cursor-pointer flex items-start gap-3 ${
              dateEntryMode === 'specific'
                ? 'bg-cyan-950/40 border-cyan-500 text-white'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <CalendarIcon className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold">موعد محدد (يوم معين أو أيام مختارة)</div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                مثال: اختيار يوم محدد مثل 11-08-2026 أو عدة أيام مستقلة من التقويم
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setDateEntryMode('range')}
            className={`p-3.5 rounded-xl border text-right transition-all cursor-pointer flex items-start gap-3 ${
              dateEntryMode === 'range'
                ? 'bg-emerald-950/40 border-emerald-500 text-white'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <CalendarRange className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold">موعد من وإلى (فترة محددة عبر تقويمين)</div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                مثال: من 03-12-2026 إلى 06-12-2026 أو من 08-12-2026 إلى 11-12-2026 ليختار العميل الفترة مباشرة
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Main Grid: Calendars + Hours (optional display to client) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Calendars Panel (7 cols) */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          {dateEntryMode === 'specific' ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-300 font-bold flex items-center gap-1.5">
                  <CalendarIcon className="w-4 h-4 text-cyan-400" />
                  <span>
                    الأيام المحددة حالياً:{' '}
                    <strong className="text-cyan-300 font-mono">{selectedDates.length}</strong> يوم
                  </span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSelectAllDaysInMonth}
                    className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-cyan-300 hover:border-cyan-500 cursor-pointer"
                  >
                    تحديد كل أيام الشهر
                  </button>
                  {selectedDates.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedDates([])}
                      className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-rose-400 hover:border-rose-500 cursor-pointer"
                    >
                      إلغاء التحديد
                    </button>
                  )}
                </div>
              </div>

              {renderMonthCalendarGrid({
                year: calYear,
                month: calMonth,
                onPrev: () => shiftMonth(calYear, calMonth, -1, setCalYear, setCalMonth),
                onNext: () => shiftMonth(calYear, calMonth, 1, setCalYear, setCalMonth),
                title: 'تقويم المواعيد المحددة (تحديد متعدد)',
                accentColor: 'cyan',
                isSelected: (iso) => selectedDates.includes(iso),
                onSelectDate: toggleDate
              })}

              {selectedDates.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedDates.map((d) => (
                    <span
                      key={d}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-950/60 border border-cyan-500/40 text-cyan-200 text-[11px] font-mono"
                    >
                      <span>{formatDateDDMMYYYY(d)}</span>
                      <button
                        type="button"
                        onClick={() => toggleDate(d)}
                        className="text-cyan-300 hover:text-white cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <CalendarRange className="w-4 h-4 text-emerald-400" />
                  <span>اختر فترة الموعد (من تاريخ ← إلى تاريخ) عبر التقويمين:</span>
                </div>
                {(rangeFromDate || rangeToDate || queuedPeriods.length > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      setRangeFromDate('');
                      setRangeToDate('');
                      setQueuedPeriods([]);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-rose-400 hover:border-rose-500 text-[11px] cursor-pointer"
                  >
                    مسح الفترات
                  </button>
                )}
              </div>

              {/* Dual Side-by-Side Calendars: Start Date Calendar & End Date Calendar */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
                    <span className="text-slate-400">من تاريخ (البداية):</span>
                    <span className="font-mono font-bold text-emerald-300">
                      {rangeFromDate ? formatDateDDMMYYYY(rangeFromDate) : 'اختر من التقويم'}
                    </span>
                  </div>
                  {renderMonthCalendarGrid({
                    year: fromCalYear,
                    month: fromCalMonth,
                    onPrev: () =>
                      shiftMonth(fromCalYear, fromCalMonth, -1, setFromCalYear, setFromCalMonth),
                    onNext: () =>
                      shiftMonth(fromCalYear, fromCalMonth, 1, setFromCalYear, setFromCalMonth),
                    title: 'التقويم (1): تاريخ البداية',
                    accentColor: 'emerald',
                    isSelected: (iso) => iso === rangeFromDate || iso === rangeToDate,
                    isInBetween: (iso) =>
                      Boolean(rangeFromDate && rangeToDate && iso > rangeFromDate && iso < rangeToDate),
                    onSelectDate: (iso) => {
                      setRangeFromDate(iso);
                      if (rangeToDate && rangeToDate < iso) {
                        setRangeToDate('');
                      }
                    }
                  })}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
                    <span className="text-slate-400">إلى تاريخ (النهاية):</span>
                    <span className="font-mono font-bold text-emerald-300">
                      {rangeToDate ? formatDateDDMMYYYY(rangeToDate) : 'اختر من التقويم'}
                    </span>
                  </div>
                  {renderMonthCalendarGrid({
                    year: toCalYear,
                    month: toCalMonth,
                    onPrev: () =>
                      shiftMonth(toCalYear, toCalMonth, -1, setToCalYear, setToCalMonth),
                    onNext: () =>
                      shiftMonth(toCalYear, toCalMonth, 1, setToCalYear, setToCalMonth),
                    title: 'التقويم (2): تاريخ النهاية',
                    accentColor: 'emerald',
                    isSelected: (iso) => iso === rangeFromDate || iso === rangeToDate,
                    isInBetween: (iso) =>
                      Boolean(rangeFromDate && rangeToDate && iso > rangeFromDate && iso < rangeToDate),
                    isDisabled: (iso) => Boolean(rangeFromDate && iso < rangeFromDate),
                    onSelectDate: (iso) => {
                      if (!rangeFromDate) {
                        setRangeFromDate(iso);
                      } else if (iso >= rangeFromDate) {
                        setRangeToDate(iso);
                      }
                    }
                  })}
                </div>
              </div>

              {/* Active Range Readout + Add Another Period */}
              <div className="bg-slate-950 border border-emerald-500/30 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <div className="text-slate-300">
                    الفترة المختارة حالياً:{' '}
                    {rangeFromDate && rangeToDate ? (
                      <strong className="text-emerald-300 font-mono">
                        من {formatDateDDMMYYYY(rangeFromDate)} إلى {formatDateDDMMYYYY(rangeToDate)}{' '}
                        ({currentRangeDays} {currentRangeDays === 1 ? 'يوم' : 'أيام'})
                      </strong>
                    ) : (
                      <span className="text-slate-500">
                        حدد تاريخ البداية من التقويم الأول والنهاية من التقويم الثاني
                      </span>
                    )}
                  </div>
                </div>
                {rangeFromDate && rangeToDate && (
                  <button
                    type="button"
                    onClick={handleQueueCurrentPeriod}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/50 text-emerald-300 text-[11px] font-bold cursor-pointer"
                  >
                    + تثبيت الفترة وإضافة فترة أخرى
                  </button>
                )}
              </div>

              {queuedPeriods.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-300">
                    الفترات المثبتة للإضافة ({queuedPeriods.length}):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {queuedPeriods.map((qp) => (
                      <span
                        key={`${qp.startDate}__${qp.endDate}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-[11px] font-mono"
                      >
                        <span>
                          {formatAvailabilitySlotDisplay({
                            date: qp.startDate,
                            endDate: qp.endDate
                          })}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setQueuedPeriods((prev) =>
                              prev.filter(
                                (p) =>
                                  !(p.startDate === qp.startDate && p.endDate === qp.endDate)
                              )
                            )
                          }
                          className="text-emerald-300 hover:text-white cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Hours Visibility Option + Hours Multi-Select + Add Button (5 cols) */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            {/* Show Hour to Client Decision */}
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
              <div className="text-xs font-bold text-white">
                هل تريد إظهار الساعة للعميل في هذا الموعد؟
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setShowTimeToClient(true)}
                  className={`px-3 py-2 rounded-lg text-[11px] font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    showTimeToClient
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/60'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>نعم، إظهار الساعة</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowTimeToClient(false)}
                  className={`px-3 py-2 rounded-lg text-[11px] font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    !showTimeToClient
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/60'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>لا، إخفاء الساعة</span>
                </button>
              </div>
            </div>

            {showTimeToClient ? (
              <>
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-400" />
                    <span className="text-sm font-bold text-white">
                      الساعات المتاحة (تحديد متعدد)
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-amber-300">
                    {selectedHours.length} ساعة
                  </span>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {Array.from(new Set([...DEFAULT_TIME_SLOTS, ...selectedHours])).map((hr) => {
                    const active = selectedHours.includes(hr);
                    return (
                      <button
                        key={hr}
                        type="button"
                        onClick={() => toggleHour(hr)}
                        className={`py-2 px-2 rounded-xl text-xs font-mono font-bold border transition-all cursor-pointer ${
                          active
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/60 shadow-sm'
                            : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                        }`}
                      >
                        {hr}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                  <input
                    type="text"
                    value={customHour}
                    onChange={(e) => setCustomHour(e.target.value)}
                    placeholder="ساعة إضافية (مثال: 10:30 ص)"
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomHour}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-bold cursor-pointer"
                  >
                    + ساعة
                  </button>
                </div>
              </>
            ) : (
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-300 space-y-1.5">
                <div className="font-bold text-cyan-300">حجز على الموعد بدون ساعة محددة</div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  لن يتم عرض ساعات اختيار للعميل في بطاقة أو نموذج الحجز لهذه المواعيد، وسيتم الحجز باختيار التاريخ أو الفترة فقط.
                </p>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-800 space-y-3">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-[11px] text-slate-300 space-y-1">
              <div>
                العنصر المختار:{' '}
                <strong className="text-white">{selectedEntity?.name || '—'}</strong>
              </div>
              <div>
                النوع:{' '}
                <strong className="text-cyan-300">
                  {dateEntryMode === 'range' ? 'من وإلى (فترة)' : 'موعد محدد'}
                </strong>{' '}
                · العدد الجاهز للحفظ:{' '}
                <strong className="text-cyan-300 font-mono">
                  {dateEntryMode === 'range' ? allPendingPeriods.length : selectedDates.length}
                </strong>{' '}
                {dateEntryMode === 'range' ? 'فترة' : 'يوم'}{' '}
                {showTimeToClient ? (
                  <>
                    × <strong className="text-amber-300 font-mono">{selectedHours.length}</strong> ساعات
                  </>
                ) : (
                  <span className="text-slate-400">(بدون إظهار ساعة للعميل)</span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleSaveSchedule}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold shadow-lg shadow-emerald-950/40 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة المواعيد المختارة</span>
            </button>
          </div>
        </div>
      </div>

      {/* Saved Schedule Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            {selectedOption?.kind === 'trip' ? (
              <Ship className="w-4 h-4 text-cyan-400" />
            ) : (
              <Compass className="w-4 h-4 text-cyan-400" />
            )}
            <h3 className="text-sm font-bold text-white">
              جدول المواعيد المحفوظة لـ «{selectedEntity?.name || '—'}» ({savedSchedule.length} موعد)
            </h3>
          </div>
        </div>

        {savedSchedule.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-500">
            لا توجد مواعيد مجدولة لهذا النشاط/الرحلة بعد. اختر التواريخ أو الفترات أعلاه ثم اضغط «إضافة المواعيد المختارة».
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {savedSchedule.map((entry) => {
              const entryKey = getBookingAvailabilityEntryKey(entry);
              const isPeriod = Boolean(entry.endDate && entry.endDate !== entry.date);
              return (
                <div
                  key={entryKey}
                  className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-start justify-between gap-2"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="text-xs font-mono font-bold text-emerald-300 flex flex-wrap items-center gap-1.5">
                      <span>{formatAvailabilitySlotDisplay(entry)}</span>
                      {isPeriod && (
                        <span className="text-[10px] text-cyan-300 font-sans">
                          ({countDaysInclusive(entry.date, entry.endDate!)} أيام)
                        </span>
                      )}
                      {entry.maxCapacity && (
                        <span className="text-[10px] text-slate-400 font-sans font-normal">
                          · {entry.maxCapacity} مقعد
                        </span>
                      )}
                    </div>
                    {entry.showTimeToClient === false || entry.timeSlots.length === 0 ? (
                      <div className="text-[11px] text-slate-400">
                        حجز بالموعد (الساعة مخفية عن العميل)
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {entry.timeSlots.map((t) => (
                          <span
                            key={t}
                            className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] font-mono text-amber-300"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveDateSchedule(entryKey)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-slate-900 transition-colors shrink-0 cursor-pointer"
                    title="حذف هذا الموعد"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
