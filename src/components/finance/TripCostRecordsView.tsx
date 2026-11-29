import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Coins,
  FileSpreadsheet,
  Filter,
  Search,
  Send,
  Trash2,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Users
} from 'lucide-react';
import type { Activity } from '../../types/activity';
import type { AppUser } from '../../types/auth';
import type { PersonProfile } from '../../types/personProfile';
import type { TripRecord } from '../../types/trip';
import type {
  OperationalCostLineItem
} from '../../types/operationalCost';
import {
  formatMultiCurrencyTotals,
  mergeCurrencyTotals,
  createEmptyCurrencyTotals,
  getNonZeroCurrencyEntries
} from '../../types/operationalCost';
import type {
  TripFinancialRecord,
  TripRecordCurrencyTotals
} from '../../types/tripCostRecord';

interface TripCostRecordsViewProps {
  currentUser: AppUser;
  records: TripFinancialRecord[];
  focusedRecordId?: string | null;
  onConsumeFocusedRecord?: () => void;
  personProfiles: PersonProfile[];
  activities: Activity[];
  trips: TripRecord[];
  onMarkRecordTransferred: (
    recordId: string,
    summary: { transferredItemsCount: number; transferredSummary: string }
  ) => void;
  onSyncCostItemsToLedger: (input: {
    entityId: string;
    entityName: string;
    date?: string;
    computedItems: Array<{ item: OperationalCostLineItem; impactEGP: number }>;
  }) => Promise<number>;
  onCreditWalletsFromRecord?: (
    record: TripFinancialRecord,
    personProfiles: PersonProfile[],
    fallbackOwnerId?: string
  ) => number;
  onDeleteRecord?: (recordId: string) => void;
  onOpenSummaryCalculator?: () => void;
}

function formatSignedMultiCurrency(totals: TripRecordCurrencyTotals): string {
  const entries = getNonZeroCurrencyEntries(totals);
  if (entries.length === 0) return '0';
  return entries
    .map((e) => (e.amount > 0 ? `+${e.compact}` : e.compact))
    .join(' + ');
}

export const TripCostRecordsView: React.FC<TripCostRecordsViewProps> = ({
  currentUser,
  records,
  focusedRecordId,
  onConsumeFocusedRecord,
  personProfiles,
  onMarkRecordTransferred,
  onSyncCostItemsToLedger,
  onCreditWalletsFromRecord,
  onDeleteRecord,
  onOpenSummaryCalculator
}) => {
  const [filterDate, setFilterDate] = useState<string>('');
  const [filterEntityKey, setFilterEntityKey] = useState<string>('__all__');
  const [filterStatus, setFilterStatus] = useState<
    'all' | 'approved' | 'completed_transferred'
  >('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [feedbackBanner, setFeedbackBanner] = useState<string>('');
  const [transferringId, setTransferringId] = useState<string | null>(null);

  // Automatically filter to focused record's date when navigated from OperationalCostsSummaryView
  useEffect(() => {
    if (!focusedRecordId) return;
    const target = records.find((r) => r.id === focusedRecordId);
    if (target) {
      setFilterDate(target.recordDate);
      setFilterEntityKey(`${target.entityType}:${target.entityId}`);
      setFilterStatus('all');
      setSearchQuery('');
      setFeedbackBanner(
        `تم اعتماد السجل المالي لـ «${target.entityName}» بتاريخ ${target.recordDate} بنجاح.`
      );
      window.setTimeout(() => setFeedbackBanner(''), 5000);
    }
    onConsumeFocusedRecord?.();
  }, [focusedRecordId, records, onConsumeFocusedRecord]);

  const entityFilterOptions = useMemo(() => {
    const map = new Map<string, { key: string; label: string }>();
    for (const r of records) {
      const key = `${r.entityType}:${r.entityId}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          label: `${r.entityType === 'trip' ? 'رحلة' : 'نشاط'}: ${r.entityName}`
        });
      }
    }
    return Array.from(map.values());
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records
      .filter((r) => {
        if (filterDate && r.recordDate !== filterDate) return false;
        if (
          filterEntityKey !== '__all__' &&
          `${r.entityType}:${r.entityId}` !== filterEntityKey
        ) {
          return false;
        }
        if (filterStatus !== 'all' && r.status !== filterStatus) return false;
        if (q) {
          const hay = `${r.entityName} ${r.entityCity || ''} ${r.recordDate} ${
            r.profileName || ''
          }`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.recordDate !== b.recordDate) {
          return b.recordDate.localeCompare(a.recordDate);
        }
        return (b.updatedAt || '').localeCompare(a.updatedAt || '');
      });
  }, [records, filterDate, filterEntityKey, filterStatus, searchQuery]);

  const kpiTotals = useMemo(() => {
    let totalCost = createEmptyCurrencyTotals();
    let totalRevenue = createEmptyCurrencyTotals();
    let totalProfit = createEmptyCurrencyTotals();
    let transferredCount = 0;

    for (const r of filteredRecords) {
      totalCost = mergeCurrencyTotals(totalCost, r.totalCostsByCurrency);
      totalRevenue = mergeCurrencyTotals(totalRevenue, r.revenueByCurrency);
      totalProfit = mergeCurrencyTotals(totalProfit, r.profitByCurrency);
      if (r.costTransferredToOwners) transferredCount += 1;
    }

    return { totalCost, totalRevenue, totalProfit, transferredCount };
  }, [filteredRecords]);

  const handleCompleteAndTransferToOwners = async (record: TripFinancialRecord) => {
    if (record.costTransferredToOwners || transferringId === record.id) return;
    setTransferringId(record.id);

    try {
      const eurRate = 52;
      const usdRate = 50;
      let ledgerSyncedCount = 0;

      // Sync each currency portion of items with an assigned PersonProfile into Bilateral Ledger
      const currencies: Array<'EGP' | 'USD' | 'EUR'> = ['EGP', 'USD', 'EUR'];
      for (const curr of currencies) {
        const computedForCurrency: Array<{
          item: OperationalCostLineItem;
          impactEGP: number;
        }> = [];

        for (const line of record.items) {
          const amt = Math.max(0, line.totalsByCurrency[curr] || 0);
          if (amt <= 0 || !line.assignedProfileId) continue;

          const impactEGP =
            curr === 'EUR' ? amt * eurRate : curr === 'USD' ? amt * usdRate : amt;

          const syntheticLineItem: OperationalCostLineItem = {
            id: `${line.itemId}:${curr}`,
            scope: line.scope,
            category: line.scope === 'internal' ? 'other' : 'external_crew',
            title: `${line.title} (${record.recordDate})`,
            calculationMethod: 'fixed_per_run',
            currency: curr,
            unitAmount: amt,
            quantity: 1,
            assignedProfileId: line.assignedProfileId,
            assignedProfileName: line.assignedProfileName,
            notes: `نقل بند تكلفة بعد إتمام «${record.entityName}» بتاريخ ${record.recordDate}`
          };

          computedForCurrency.push({ item: syntheticLineItem, impactEGP });
        }

        if (computedForCurrency.length > 0) {
          const count = await onSyncCostItemsToLedger({
            entityId: `${record.id}:${curr}`,
            entityName: `${record.entityName} (${record.recordDate})`,
            date: record.recordDate,
            computedItems: computedForCurrency
          });
          ledgerSyncedCount += count;
        }
      }

      // Also credit wallets idempotently
      const walletsCount = onCreditWalletsFromRecord
        ? onCreditWalletsFromRecord(record, personProfiles, currentUser.id)
        : 0;

      const nonZeroItemsCount = record.items.filter(
        (it) =>
          (it.totalsByCurrency.EGP || 0) > 0 ||
          (it.totalsByCurrency.USD || 0) > 0 ||
          (it.totalsByCurrency.EUR || 0) > 0
      ).length;

      const summaryText = `تم نقل ${nonZeroItemsCount} بند (${ledgerSyncedCount} قيد بكشوف الحساب · ${walletsCount} محفظة/مستفيد)`;

      onMarkRecordTransferred(record.id, {
        transferredItemsCount: nonZeroItemsCount,
        transferredSummary: summaryText
      });

      setFeedbackBanner(
        `تم إتمام «${record.entityName}» (${record.recordDate}) ونقل بنود التكلفة إلى أصحابها الفعليين بنجاح.`
      );
      window.setTimeout(() => setFeedbackBanner(''), 5000);
    } finally {
      setTransferringId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-cyan-400" />
            <span>سجل تكاليف وأرباح الرحلات والأنشطة</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            عرض السجلات المعتمدة حسب التاريخ شاملة التكلفة التشغيلية، أعداد الأفراد (بالغ – طفل – رضيع)، الإيرادات، الفرق، الأرباح، وترحيل بنود التكلفة لأصحابها الفعليين بعد الإتمام.
          </p>
        </div>

        {onOpenSummaryCalculator && (
          <button
            type="button"
            onClick={onOpenSummaryCalculator}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold transition-colors cursor-pointer shrink-0"
          >
            <ArrowRight className="w-4 h-4 text-emerald-400" />
            <span>العودة إلى حساب مجمل التكاليف</span>
          </button>
        )}
      </div>

      {feedbackBanner && (
        <div className="bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 rounded-xl px-4 py-3 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{feedbackBanner}</span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-1">
          <span className="text-[11px] text-slate-400 block">عدد السجلات المعروضة</span>
          <div className="text-xl font-bold font-mono text-white">
            {filteredRecords.length}
          </div>
          <span className="text-[10px] text-emerald-400 font-semibold">
            {kpiTotals.transferredCount} سجل مرحل لأصحابه الفعليين
          </span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-1">
          <span className="text-[11px] text-slate-400 block">إجمالي التكاليف المحسوبة</span>
          <div className="text-base font-bold font-mono text-amber-300 tabular-nums">
            {formatMultiCurrencyTotals(kpiTotals.totalCost, '0')}
          </div>
          <span className="text-[10px] text-slate-500">
            من حساب مجمل التكاليف بعد الرحلة
          </span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-1">
          <span className="text-[11px] text-slate-400 block">إجمالي إيرادات الحجوزات</span>
          <div className="text-base font-bold font-mono text-cyan-300 tabular-nums">
            {formatMultiCurrencyTotals(kpiTotals.totalRevenue, '0')}
          </div>
          <span className="text-[10px] text-slate-500">
            إجمالي الحجوزات المرتبطة بالتاريخ
          </span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-1">
          <span className="text-[11px] text-slate-400 block">صافي الفرق والأرباح</span>
          <div className="text-base font-bold font-mono text-emerald-300 tabular-nums">
            {formatSignedMultiCurrency(kpiTotals.totalProfit)}
          </div>
          <span className="text-[10px] text-slate-500">
            الإيراد ناقص التكلفة لكل عملة على حدة
          </span>
        </div>
      </div>

      {/* Filters Bar */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3 space-y-1">
            <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <span>تصفية حسب التاريخ</span>
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="w-full min-h-[38px] bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-cyan-500"
              />
              {filterDate && (
                <button
                  type="button"
                  onClick={() => setFilterDate('')}
                  className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 whitespace-nowrap cursor-pointer"
                >
                  الكل
                </button>
              )}
            </div>
          </div>

          <div className="md:col-span-4 space-y-1">
            <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-cyan-400" />
              <span>الرحلة / النشاط</span>
            </label>
            <select
              value={filterEntityKey}
              onChange={(e) => setFilterEntityKey(e.target.value)}
              className="w-full min-h-[38px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              <option value="__all__">جميع الرحلات والأنشطة ({entityFilterOptions.length})</option>
              {entityFilterOptions.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 space-y-1">
            <label className="text-[11px] font-semibold text-slate-300 block">
              حالة الإتمام والترحيل
            </label>
            <select
              value={filterStatus}
              onChange={(e) =>
                setFilterStatus(
                  e.target.value as 'all' | 'approved' | 'completed_transferred'
                )
              }
              className="w-full min-h-[38px] bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              <option value="all">الكل</option>
              <option value="approved">معتمد بانتظار الإتمام</option>
              <option value="completed_transferred">مكتمل ومرحل لأصحابه</option>
            </select>
          </div>

          <div className="md:col-span-3 space-y-1">
            <label className="text-[11px] font-semibold text-slate-300 block">بحث</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث بالاسم أو التاريخ..."
                className="w-full min-h-[38px] bg-slate-950 border border-slate-700 rounded-xl pr-8 pl-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Records List */}
      {filteredRecords.length === 0 ? (
        <div className="bg-slate-900 border border-dashed border-slate-700 rounded-2xl p-10 text-center space-y-3">
          <FileSpreadsheet className="w-8 h-8 text-slate-500 mx-auto" />
          <p className="text-sm font-bold text-white">
            لا توجد سجلات مالية معتمدة مطابقة للتصفية الحالية
          </p>
          <p className="text-xs text-slate-400">
            انتقل إلى «حساب مجمل التكاليف بعد الرحلة / النشاط» ثم اضغط «اعتماد» لحفظ السجل وعرضه هنا.
          </p>
          {onOpenSummaryCalculator && (
            <button
              type="button"
              onClick={onOpenSummaryCalculator}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
            >
              <span>فتح حساب مجمل التكاليف</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {filteredRecords.map((record) => {
            const totalAdults = record.paxCounts.egAdult + record.paxCounts.fgAdult;
            const totalChildren = record.paxCounts.egChild + record.paxCounts.fgChild;
            const totalInfants = record.paxCounts.egInfant + record.paxCounts.fgInfant;
            const totalPax = totalAdults + totalChildren + totalInfants;
            const profitEntries = getNonZeroCurrencyEntries(record.profitByCurrency);
            const hasLoss = profitEntries.some((e) => e.amount < 0);

            return (
              <article
                key={record.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-5 shadow-lg"
              >
                {/* Record Header */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          record.entityType === 'trip'
                            ? 'bg-amber-950/60 border-amber-500/40 text-amber-200'
                            : 'bg-cyan-950/60 border-cyan-500/40 text-cyan-200'
                        }`}
                      >
                        {record.entityType === 'trip' ? 'رحلة' : 'نشاط'}
                      </span>
                      <h2 className="text-base font-bold text-white">
                        {record.entityName}
                      </h2>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-slate-950 border border-amber-500/40 text-amber-300 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>{record.recordDate}</span>
                      </span>
                      {record.costTransferredToOwners ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>تم الإتمام وترحيل بنود التكلفة لأصحابها الفعليين</span>
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-950/60 border border-amber-500/30 text-amber-200">
                          معتمد · بانتظار إتمام الرحلة ونقل البنود
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                      {record.entityCity && <span>الموقع: {record.entityCity}</span>}
                      {record.profileName && <span>ملف التشغيل: {record.profileName}</span>}
                      <span>عدد الحجوزات المطابقة: {record.matchedBookingsCount}</span>
                      {record.approvedByUserName && (
                        <span>المعتمد: {record.approvedByUserName}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!record.costTransferredToOwners ? (
                      <button
                        type="button"
                        disabled={transferringId === record.id}
                        onClick={() => void handleCompleteAndTransferToOwners(record)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer shadow-sm"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>
                          {transferringId === record.id
                            ? 'جاري نقل البنود...'
                            : 'إتمام الرحلة / النشاط ونقل بنود التكلفة لأصحابها الفعليين'}
                        </span>
                      </button>
                    ) : (
                      <div className="px-3.5 py-2 rounded-xl bg-emerald-950/50 border border-emerald-500/30 text-[11px] text-emerald-200 font-semibold">
                        {record.transferredSummary || 'تم نقل جميع البنود لأصحابها الفعليين'}
                      </div>
                    )}

                    {onDeleteRecord && (
                      <button
                        type="button"
                        onClick={() => onDeleteRecord(record.id)}
                        className="p-2 rounded-xl bg-slate-950 hover:bg-red-950/60 border border-slate-800 hover:border-red-500/40 text-slate-400 hover:text-red-300 transition-colors cursor-pointer"
                        title="حذف السجل"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Passenger Breakdown + Financial Statement Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* Pax Breakdown: بالغ - طفل - رضيع */}
                  <div className="lg:col-span-5 bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-cyan-400" />
                        <span>بيان أعداد الأفراد (بالغ – طفل – رضيع)</span>
                      </span>
                      <span className="text-xs font-mono font-bold text-cyan-300">
                        الإجمالي: {totalPax}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                        <span className="text-[10px] text-slate-400 block">بالغ</span>
                        <span className="text-base font-bold font-mono text-white">
                          {totalAdults}
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-0.5 font-mono">
                          مصري {record.paxCounts.egAdult} · أجنبي {record.paxCounts.fgAdult}
                        </span>
                      </div>
                      <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                        <span className="text-[10px] text-slate-400 block">طفل</span>
                        <span className="text-base font-bold font-mono text-white">
                          {totalChildren}
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-0.5 font-mono">
                          مصري {record.paxCounts.egChild} · أجنبي {record.paxCounts.fgChild}
                        </span>
                      </div>
                      <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                        <span className="text-[10px] text-slate-400 block">رضيع</span>
                        <span className="text-base font-bold font-mono text-white">
                          {totalInfants}
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-0.5 font-mono">
                          مصري {record.paxCounts.egInfant} · أجنبي {record.paxCounts.fgInfant}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Operational Cost + Revenue + Difference + Profit */}
                  <div className="lg:col-span-7 bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Coins className="w-4 h-4 text-amber-400" />
                        <span>التكلفة المحسوبة · الإيرادات · الفرق والأرباح</span>
                      </span>
                      {hasLoss ? (
                        <span className="text-[10px] font-bold text-rose-300 flex items-center gap-1">
                          <TrendingDown className="w-3.5 h-3.5" />
                          <span>يوجد عجز بإحدى العملات</span>
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-emerald-300 flex items-center gap-1">
                          <TrendingUp className="w-3.5 h-3.5" />
                          <span>ملخص الأرباح حسب العملة</span>
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 space-y-1">
                        <span className="text-[10px] text-slate-400 block">
                          التكلفة التشغيلية المحسوبة
                        </span>
                        <div className="text-xs font-bold font-mono text-amber-300 tabular-nums">
                          {formatMultiCurrencyTotals(record.totalCostsByCurrency, '0')}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          داخلي: {formatMultiCurrencyTotals(record.internalCostsByCurrency, '0')}
                          <br />
                          خارجي: {formatMultiCurrencyTotals(record.externalCostsByCurrency, '0')}
                        </div>
                      </div>

                      <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 space-y-1">
                        <span className="text-[10px] text-slate-400 block">
                          إيرادات الحجوزات
                        </span>
                        <div className="text-xs font-bold font-mono text-cyan-300 tabular-nums">
                          {formatMultiCurrencyTotals(record.revenueByCurrency, '0')}
                        </div>
                        <span className="text-[10px] text-slate-500 block">
                          {record.matchedBookingsCount} حجز فعلي
                        </span>
                      </div>

                      <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 space-y-1">
                        <span className="text-[10px] text-slate-400 block">
                          الفرق (الإيراد - التكلفة)
                        </span>
                        <div
                          className={`text-xs font-bold font-mono tabular-nums ${
                            hasLoss ? 'text-rose-300' : 'text-emerald-300'
                          }`}
                        >
                          {formatSignedMultiCurrency(record.differenceByCurrency)}
                        </div>
                      </div>

                      <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-lg p-2.5 space-y-1">
                        <span className="text-[10px] text-emerald-200 block font-semibold">
                          احتساب الأرباح الصافية
                        </span>
                        <div
                          className={`text-sm font-bold font-mono tabular-nums ${
                            hasLoss ? 'text-rose-300' : 'text-emerald-300'
                          }`}
                        >
                          {formatSignedMultiCurrency(record.profitByCurrency)}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Itemized Cost Lines & Actual Owners */}
                {record.items.length > 0 && (
                  <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/60">
                    <div className="px-3.5 py-2.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-200 flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-amber-400" />
                        <span>تفاصيل بنود التكلفة التشغيلية وأصحابها الفعليين ({record.items.length})</span>
                      </span>
                      {record.transferredAt && (
                        <span className="text-[10px] font-mono text-emerald-300">
                          تاريخ الترحيل: {record.transferredAt.slice(0, 10)}
                        </span>
                      )}
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-right text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-slate-800 text-[11px] text-slate-400 bg-slate-950/80">
                            <th className="px-3.5 py-2 font-semibold">البند</th>
                            <th className="px-3 py-2 font-semibold">النطاق</th>
                            <th className="px-3 py-2 font-semibold">طريقة الاحتساب</th>
                            <th className="px-3 py-2 font-semibold">صاحب الاستحقاق الفعلي</th>
                            <th className="px-3 py-2 font-semibold">قيمة التكلفة المحسوبة</th>
                            <th className="px-3.5 py-2 font-semibold">حالة النقل</th>
                          </tr>
                        </thead>
                        <tbody>
                          {record.items.map((line) => (
                            <tr
                              key={line.itemId}
                              className="border-t border-slate-800/70 hover:bg-slate-900/50"
                            >
                              <td className="px-3.5 py-2.5 font-semibold text-white">
                                {line.title}
                              </td>
                              <td className="px-3 py-2.5">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                                    line.scope === 'internal'
                                      ? 'bg-cyan-950/50 border-cyan-500/30 text-cyan-300'
                                      : 'bg-amber-950/50 border-amber-500/30 text-amber-300'
                                  }`}
                                >
                                  {line.scope === 'internal' ? 'داخلي' : 'خارجي'}
                                </span>
                              </td>
                              <td className="px-3 py-2.5 text-slate-300 text-[11px]">
                                {line.pricingBasis === 'fixed_trip'
                                  ? 'ثابت على مستوى الرحلة'
                                  : 'لكل فرد (مصري / أجنبي)'}
                              </td>
                              <td className="px-3 py-2.5 text-slate-200">
                                {line.assignedProfileName ? (
                                  <span className="inline-flex items-center gap-1 font-semibold">
                                    <UserCheck className="w-3 h-3 text-emerald-400" />
                                    <span>{line.assignedProfileName}</span>
                                  </span>
                                ) : (
                                  <span className="text-slate-500">
                                    {line.scope === 'internal'
                                      ? 'صاحب النشاط / الرحلة'
                                      : 'غير محدد'}
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-2.5 font-mono font-bold text-amber-300 tabular-nums">
                                {formatMultiCurrencyTotals(line.totalsByCurrency, '0')}
                              </td>
                              <td className="px-3.5 py-2.5">
                                {record.costTransferredToOwners ? (
                                  <span className="text-[11px] font-bold text-emerald-300">
                                    تم النقل لصاحبه الفعلي
                                  </span>
                                ) : (
                                  <span className="text-[11px] text-slate-400">
                                    بانتظار إتمام الرحلة
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
