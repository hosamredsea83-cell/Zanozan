import React, { useState } from 'react';
import {
  Calendar,
  Check,
  Coins,
  ExternalLink,
  Fuel,
  Link2,
  Plus,
  Truck,
  UserCheck,
  Users
} from 'lucide-react';
import {
  type ActivityCostProfile,
  type CostCurrency,
  type CostEntityType,
  type CurrencyTotals,
  type OperationalCostLineItem,
  COST_CATEGORY_META,
  addCurrencyAmount,
  createEmptyCurrencyTotals,
  formatCostProfileDateRange,
  formatCurrencyAmount,
  formatCurrencyCompact,
  formatMultiCurrencyTotals,
  getCostProfileLinkedEntities,
  getNonZeroCurrencyEntries,
  mergeCurrencyTotals
} from '../../types/operationalCost';

export interface OperationalCostPaxCounts {
  egAdult: number;
  egChild: number;
  egInfant: number;
  fgAdult: number;
  fgChild: number;
  fgInfant: number;
}

export interface OperationalCostTableCardProps {
  costProfiles: ActivityCostProfile[];
  currentEntityId?: string;
  currentEntityType?: CostEntityType;
  entityNoun?: string;
  isNewEntity?: boolean;
  onOpenOperationalCosts?: () => void;
  onDirectOpenOperationalCosts?: () => void;
  /** Optional controlled passenger counts (used when post-trip view auto-fills from bookings) */
  paxCounts?: OperationalCostPaxCounts;
  onChangePaxCounts?: React.Dispatch<React.SetStateAction<OperationalCostPaxCounts>>;
  /** Optional controlled active profile ID */
  selectedProfileId?: string;
  onSelectProfileId?: (profileId: string) => void;
  /** Optional extra controls rendered inside the passenger-count bar (e.g. pull actual bookings) */
  extraPaxAction?: React.ReactNode;
}

export interface CostAudiencePart {
  tier: 'adult' | 'child' | 'infant';
  label: string;
  unitAmount: number;
  currency: CostCurrency;
  pax: number;
  totalAmount: number;
}

export function extractItemCellsWithPax(
  item: OperationalCostLineItem,
  costPaxCounts: OperationalCostPaxCounts
) {
  const isFixed = item.calculationMethod === 'fixed_per_run';
  const isPerPerson = item.calculationMethod === 'per_person';
  const isPercent = item.calculationMethod === 'percent_of_price';

  const egParts: CostAudiencePart[] = [];
  const fgParts: CostAudiencePart[] = [];
  const egTotals = createEmptyCurrencyTotals();
  const fgTotals = createEmptyCurrencyTotals();
  const fixedTotals = createEmptyCurrencyTotals();

  if (isFixed) {
    const amt = Math.max(0, item.unitAmount || 0);
    if (amt > 0) {
      addCurrencyAmount(fixedTotals, item.currency, amt);
    }
  } else if (isPerPerson) {
    if (item.perPersonBreakdown) {
      const bd = item.perPersonBreakdown;
      const egCurr: CostCurrency = bd.egyptianCurrency ?? 'EGP';
      const fgCurr: CostCurrency = bd.foreignerCurrency ?? 'EUR';

      const egCandidates: Array<{
        tier: 'adult' | 'child' | 'infant';
        label: string;
        unitAmount: number;
        pax: number;
      }> = [
        {
          tier: 'adult',
          label: 'فرد',
          unitAmount: Math.max(0, bd.egyptian.adultPrice || 0),
          pax: costPaxCounts.egAdult
        },
        {
          tier: 'child',
          label: 'طفل',
          unitAmount: Math.max(0, bd.egyptian.childPrice || 0),
          pax: costPaxCounts.egChild
        },
        {
          tier: 'infant',
          label: 'رضيع',
          unitAmount: Math.max(0, bd.egyptian.infantPrice || 0),
          pax: costPaxCounts.egInfant
        }
      ];
      for (const c of egCandidates) {
        if (c.unitAmount > 0) {
          const totalAmount = c.unitAmount * c.pax;
          egParts.push({ ...c, currency: egCurr, totalAmount });
          addCurrencyAmount(egTotals, egCurr, totalAmount);
        }
      }

      const fgCandidates: Array<{
        tier: 'adult' | 'child' | 'infant';
        label: string;
        unitAmount: number;
        pax: number;
      }> = [
        {
          tier: 'adult',
          label: 'فرد',
          unitAmount: Math.max(0, bd.foreigner.adultPrice || 0),
          pax: costPaxCounts.fgAdult
        },
        {
          tier: 'child',
          label: 'طفل',
          unitAmount: Math.max(0, bd.foreigner.childPrice || 0),
          pax: costPaxCounts.fgChild
        },
        {
          tier: 'infant',
          label: 'رضيع',
          unitAmount: Math.max(0, bd.foreigner.infantPrice || 0),
          pax: costPaxCounts.fgInfant
        }
      ];
      for (const c of fgCandidates) {
        if (c.unitAmount > 0) {
          const totalAmount = c.unitAmount * c.pax;
          fgParts.push({ ...c, currency: fgCurr, totalAmount });
          addCurrencyAmount(fgTotals, fgCurr, totalAmount);
        }
      }
    } else if (item.tieredRates) {
      const tr = item.tieredRates;
      const egCandidates = [
        {
          tier: 'adult' as const,
          label: 'فرد',
          unitAmount: Math.max(0, tr.adultEGP || 0),
          pax: costPaxCounts.egAdult
        },
        {
          tier: 'child' as const,
          label: 'طفل',
          unitAmount: Math.max(0, tr.childEGP || 0),
          pax: costPaxCounts.egChild
        },
        {
          tier: 'infant' as const,
          label: 'رضيع',
          unitAmount: Math.max(0, tr.infantEGP || 0),
          pax: costPaxCounts.egInfant
        }
      ];
      for (const c of egCandidates) {
        if (c.unitAmount > 0) {
          const totalAmount = c.unitAmount * c.pax;
          egParts.push({ ...c, currency: 'EGP', totalAmount });
          addCurrencyAmount(egTotals, 'EGP', totalAmount);
        }
      }

      const fgCandidates = [
        {
          tier: 'adult' as const,
          label: 'فرد',
          unitAmount: Math.max(0, tr.adultEUR || 0),
          pax: costPaxCounts.fgAdult
        },
        {
          tier: 'child' as const,
          label: 'طفل',
          unitAmount: Math.max(0, tr.childEUR || 0),
          pax: costPaxCounts.fgChild
        },
        {
          tier: 'infant' as const,
          label: 'رضيع',
          unitAmount: Math.max(0, tr.infantEUR || 0),
          pax: costPaxCounts.fgInfant
        }
      ];
      for (const c of fgCandidates) {
        if (c.unitAmount > 0) {
          const totalAmount = c.unitAmount * c.pax;
          fgParts.push({ ...c, currency: 'EUR', totalAmount });
          addCurrencyAmount(fgTotals, 'EUR', totalAmount);
        }
      }
    } else if ((item.unitAmount || 0) > 0) {
      const unitAmount = Math.max(0, item.unitAmount || 0);
      const egTotal = unitAmount * costPaxCounts.egAdult;
      const fgTotal = unitAmount * costPaxCounts.fgAdult;
      egParts.push({
        tier: 'adult',
        label: 'فرد',
        unitAmount,
        currency: item.currency,
        pax: costPaxCounts.egAdult,
        totalAmount: egTotal
      });
      fgParts.push({
        tier: 'adult',
        label: 'فرد',
        unitAmount,
        currency: item.currency,
        pax: costPaxCounts.fgAdult,
        totalAmount: fgTotal
      });
      addCurrencyAmount(egTotals, item.currency, egTotal);
      addCurrencyAmount(fgTotals, item.currency, fgTotal);
    }
  }

  const rowTotals = mergeCurrencyTotals(mergeCurrencyTotals(egTotals, fgTotals), fixedTotals);

  return {
    isFixed,
    isPerPerson,
    isPercent,
    egParts,
    fgParts,
    egTotals,
    fgTotals,
    fixedTotals,
    rowTotals
  };
}

export function summarizeCostSectionWithPax(
  list: OperationalCostLineItem[],
  costPaxCounts: OperationalCostPaxCounts
) {
  const egTotals = createEmptyCurrencyTotals();
  const fgTotals = createEmptyCurrencyTotals();
  const fixedTotals = createEmptyCurrencyTotals();
  const egAdultTotals = createEmptyCurrencyTotals();
  const egChildTotals = createEmptyCurrencyTotals();
  const egInfantTotals = createEmptyCurrencyTotals();
  const fgAdultTotals = createEmptyCurrencyTotals();
  const fgChildTotals = createEmptyCurrencyTotals();
  const fgInfantTotals = createEmptyCurrencyTotals();

  for (const item of list) {
    const cells = extractItemCellsWithPax(item, costPaxCounts);
    for (const p of cells.egParts) {
      addCurrencyAmount(egTotals, p.currency, p.totalAmount);
      if (p.tier === 'adult') addCurrencyAmount(egAdultTotals, p.currency, p.totalAmount);
      if (p.tier === 'child') addCurrencyAmount(egChildTotals, p.currency, p.totalAmount);
      if (p.tier === 'infant') addCurrencyAmount(egInfantTotals, p.currency, p.totalAmount);
    }
    for (const p of cells.fgParts) {
      addCurrencyAmount(fgTotals, p.currency, p.totalAmount);
      if (p.tier === 'adult') addCurrencyAmount(fgAdultTotals, p.currency, p.totalAmount);
      if (p.tier === 'child') addCurrencyAmount(fgChildTotals, p.currency, p.totalAmount);
      if (p.tier === 'infant') addCurrencyAmount(fgInfantTotals, p.currency, p.totalAmount);
    }
    for (const entry of getNonZeroCurrencyEntries(cells.fixedTotals)) {
      addCurrencyAmount(fixedTotals, entry.currency, entry.amount);
    }
  }

  const perPersonTotals = mergeCurrencyTotals(egTotals, fgTotals);
  const grandTotals = mergeCurrencyTotals(perPersonTotals, fixedTotals);

  return {
    egTotals,
    fgTotals,
    fixedTotals,
    perPersonTotals,
    grandTotals,
    egAdultTotals,
    egChildTotals,
    egInfantTotals,
    fgAdultTotals,
    fgChildTotals,
    fgInfantTotals
  };
}

export function computeOperationalCostSummary(
  profile: ActivityCostProfile,
  paxCounts: OperationalCostPaxCounts
) {
  const internalItems = profile.items.filter((it) => it.scope === 'internal');
  const externalItems = profile.items.filter((it) => it.scope === 'external');
  const internalSummary = summarizeCostSectionWithPax(internalItems, paxCounts);
  const externalSummary = summarizeCostSectionWithPax(externalItems, paxCounts);
  const overallGrandTotal = mergeCurrencyTotals(
    internalSummary.grandTotals,
    externalSummary.grandTotals
  );

  const itemLines = profile.items.map((item) => {
    const cells = extractItemCellsWithPax(item, paxCounts);
    return {
      item,
      totalsByCurrency: cells.rowTotals
    };
  });

  return {
    internalItems,
    externalItems,
    internalSummary,
    externalSummary,
    overallGrandTotal,
    itemLines
  };
}

export const OperationalCostTableCard: React.FC<OperationalCostTableCardProps> = ({
  costProfiles,
  currentEntityId,
  currentEntityType,
  entityNoun = 'النشاط / الرحلة',
  isNewEntity = false,
  onOpenOperationalCosts,
  onDirectOpenOperationalCosts,
  paxCounts: controlledPaxCounts,
  onChangePaxCounts,
  selectedProfileId: controlledProfileId,
  onSelectProfileId,
  extraPaxAction
}) => {
  const [internalSelectedProfileId, setInternalSelectedProfileId] = useState<string>('');
  const [internalPaxCounts, setInternalPaxCounts] = useState<OperationalCostPaxCounts>({
    egAdult: 10,
    egChild: 0,
    egInfant: 0,
    fgAdult: 10,
    fgChild: 0,
    fgInfant: 0
  });

  const costPaxCounts = controlledPaxCounts ?? internalPaxCounts;
  const setCostPaxCounts = onChangePaxCounts ?? setInternalPaxCounts;

  const selectedCostProfileId = controlledProfileId ?? internalSelectedProfileId;
  const setSelectedCostProfileId = (id: string) => {
    if (onSelectProfileId) {
      onSelectProfileId(id);
    } else {
      setInternalSelectedProfileId(id);
    }
  };

  const activeCostProfile =
    costProfiles.length === 0
      ? null
      : costProfiles.find((p) => p.id === selectedCostProfileId) || costProfiles[0];

  if (!activeCostProfile) {
    return (
      <>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Coins className="w-4 h-4 text-amber-400" />
              <span>التكلفة التشغيلية المرتبطة</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                غير مربوط بملف تكلفة
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              يتم استدعاء ملف التكلفة المحفوظ من صفحة «التكلفة التشغيلية» في الشريط الجانبي وعرضه هنا تلقائياً في جدول التكلفة.
            </p>
          </div>
        </div>

        <div className="bg-slate-950/75 border border-dashed border-slate-700 rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-bold text-white">
              لا يوجد ملف تكلفة تشغيلية مربوط بـ {entityNoun} حتى الآن
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">
              {isNewEntity
                ? `احفظ ${entityNoun} ثم سيتم فتح صفحة «التكلفة التشغيلية» بالشريط الجانبي لإضافة بنود التكلفة الداخلية والخارجية الخاصة به.`
                : `افتح صفحة «التكلفة التشغيلية» بالشريط الجانبي لإضافة ملف التكلفة الخاص بـ ${entityNoun}، وسيظهر هنا مباشرة فور حفظه.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenOperationalCosts && (
              <button
                type="button"
                onClick={onOpenOperationalCosts}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition-colors whitespace-nowrap cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {isNewEntity
                    ? 'حفظ وفتح التكلفة التشغيلية للإضافة'
                    : 'فتح التكلفة التشغيلية وعمل إضافة'}
                </span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
            {isNewEntity && onDirectOpenOperationalCosts && (
              <button
                type="button"
                onClick={onDirectOpenOperationalCosts}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>فتح التكلفة التشغيلية</span>
              </button>
            )}
          </div>
        </div>
      </>
    );
  }

  type AudiencePart = CostAudiencePart;

  const extractItemCells = (item: OperationalCostLineItem) =>
    extractItemCellsWithPax(item, costPaxCounts);

  const internalItems = activeCostProfile.items.filter((it) => it.scope === 'internal');
  const externalItems = activeCostProfile.items.filter((it) => it.scope === 'external');
  const activeLinkedEntities = getCostProfileLinkedEntities(activeCostProfile);
  const otherSharedEntities = currentEntityId
    ? activeLinkedEntities.filter(
        (ref) => !(ref.entityId === currentEntityId && (!currentEntityType || ref.entityType === currentEntityType))
      )
    : activeLinkedEntities;

  const internalSummary = summarizeCostSectionWithPax(internalItems, costPaxCounts);
  const externalSummary = summarizeCostSectionWithPax(externalItems, costPaxCounts);

  const totalEgAll = mergeCurrencyTotals(internalSummary.egTotals, externalSummary.egTotals);
  const totalFgAll = mergeCurrencyTotals(internalSummary.fgTotals, externalSummary.fgTotals);
  const totalPerPersonAll = mergeCurrencyTotals(totalEgAll, totalFgAll);
  const totalFixed = mergeCurrencyTotals(
    internalSummary.fixedTotals,
    externalSummary.fixedTotals
  );
  const overallGrandTotal = mergeCurrencyTotals(totalPerPersonAll, totalFixed);

  const egPaxTotal =
    costPaxCounts.egAdult + costPaxCounts.egChild + costPaxCounts.egInfant;
  const fgPaxTotal =
    costPaxCounts.fgAdult + costPaxCounts.fgChild + costPaxCounts.fgInfant;
  const totalEnteredPax = egPaxTotal + fgPaxTotal;

  const totalEgAdultAll = mergeCurrencyTotals(
    internalSummary.egAdultTotals,
    externalSummary.egAdultTotals
  );
  const totalEgChildAll = mergeCurrencyTotals(
    internalSummary.egChildTotals,
    externalSummary.egChildTotals
  );
  const totalEgInfantAll = mergeCurrencyTotals(
    internalSummary.egInfantTotals,
    externalSummary.egInfantTotals
  );
  const totalFgAdultAll = mergeCurrencyTotals(
    internalSummary.fgAdultTotals,
    externalSummary.fgAdultTotals
  );
  const totalFgChildAll = mergeCurrencyTotals(
    internalSummary.fgChildTotals,
    externalSummary.fgChildTotals
  );
  const totalFgInfantAll = mergeCurrencyTotals(
    internalSummary.fgInfantTotals,
    externalSummary.fgInfantTotals
  );

  const renderTierCell = (
    parts: AudiencePart[],
    tier: 'adult' | 'child' | 'infant',
    isPercent: boolean,
    percentValue: number,
    accentText: string
  ) => {
    if (isPercent) {
      return tier === 'adult' ? (
        <span className="font-mono text-[11px] font-semibold text-indigo-300">
          {percentValue}% من السعر
        </span>
      ) : (
        <span className="text-slate-600 font-mono">—</span>
      );
    }

    const tierParts = parts.filter((p) => p.tier === tier);
    if (tierParts.length === 0) {
      return <span className="text-slate-600 font-mono">—</span>;
    }

    return (
      <div className="space-y-1">
        {tierParts.map((part) => (
          <div
            key={`${part.tier}-${part.currency}`}
            className="space-y-0.5 text-[11px]"
          >
            <div className="font-mono text-slate-200 font-semibold">
              {formatCurrencyCompact(part.unitAmount, part.currency)}
            </div>
            {part.pax > 0 && (
              <div className={`font-mono font-bold tabular-nums text-[10px] ${accentText}`}>
                ×{part.pax} = {formatCurrencyCompact(part.totalAmount, part.currency)}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  const renderTierSubtotalCell = (
    totals: CurrencyTotals,
    pax: number,
    accentText: string
  ) => {
    const hasAny = getNonZeroCurrencyEntries(totals).length > 0;
    return (
      <div className="space-y-0.5">
        <div
          className={`font-mono font-bold text-xs tabular-nums ${
            hasAny ? accentText : 'text-slate-500'
          }`}
        >
          {formatMultiCurrencyTotals(totals, '0')}
        </div>
        {pax > 0 && hasAny && (
          <div className="text-[10px] font-mono text-slate-400">({pax} شخص)</div>
        )}
      </div>
    );
  };

  const renderCostRow = (
    item: OperationalCostLineItem,
    scope: 'internal' | 'external'
  ) => {
    const cells = extractItemCells(item);
    const statementName =
      item.title?.trim() ||
      item.catalogRefName ||
      COST_CATEGORY_META[item.category].label;
    const catalogLabel =
      item.catalogRefName || COST_CATEGORY_META[item.category].label;

    return (
      <tr
        key={item.id}
        className="border-t border-slate-800/80 hover:bg-slate-900/60 transition-colors align-top"
      >
        {/* 1. البند (اسم البيان + التصنيف + الشريك إن وجد) */}
        <td className="px-3.5 py-3">
          <div className="space-y-1">
            <div className="font-bold text-white text-xs leading-snug">
              {statementName}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                  scope === 'internal'
                    ? 'bg-cyan-950/60 border-cyan-500/30 text-cyan-300'
                    : 'bg-amber-950/60 border-amber-500/30 text-amber-300'
                }`}
              >
                {catalogLabel}
              </span>
              {scope === 'external' && item.assignedProfileName && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-900 border border-amber-500/30 text-amber-200 inline-flex items-center gap-1">
                  <UserCheck className="w-3 h-3 text-amber-400" />
                  <span>{item.assignedProfileName}</span>
                </span>
              )}
            </div>
            {item.notes && item.notes.trim() && (
              <div className="text-[10px] text-slate-400 leading-relaxed">
                {item.notes}
              </div>
            )}
          </div>
        </td>

        {/* 2. مصري — فرد */}
        <td className="px-2.5 py-3 border-r border-slate-800/60">
          {renderTierCell(
            cells.egParts,
            'adult',
            cells.isPercent,
            item.unitAmount || 0,
            'text-emerald-300'
          )}
        </td>

        {/* 3. مصري — طفل */}
        <td className="px-2.5 py-3 border-r border-slate-800/60">
          {renderTierCell(
            cells.egParts,
            'child',
            cells.isPercent,
            item.unitAmount || 0,
            'text-emerald-300'
          )}
        </td>

        {/* 4. مصري — رضيع */}
        <td className="px-2.5 py-3 border-r border-slate-800/60">
          {renderTierCell(
            cells.egParts,
            'infant',
            cells.isPercent,
            item.unitAmount || 0,
            'text-emerald-300'
          )}
        </td>

        {/* 5. أجنبي — فرد */}
        <td className="px-2.5 py-3 border-r border-slate-800/60">
          {renderTierCell(
            cells.fgParts,
            'adult',
            cells.isPercent,
            item.unitAmount || 0,
            'text-cyan-300'
          )}
        </td>

        {/* 6. أجنبي — طفل */}
        <td className="px-2.5 py-3 border-r border-slate-800/60">
          {renderTierCell(
            cells.fgParts,
            'child',
            cells.isPercent,
            item.unitAmount || 0,
            'text-cyan-300'
          )}
        </td>

        {/* 7. أجنبي — رضيع */}
        <td className="px-2.5 py-3 border-r border-slate-800/60">
          {renderTierCell(
            cells.fgParts,
            'infant',
            cells.isPercent,
            item.unitAmount || 0,
            'text-cyan-300'
          )}
        </td>

        {/* 8. على مستوى الرحلة */}
        <td className="px-3.5 py-3 border-r border-slate-800/60">
          {cells.isFixed ? (
            <span
              className={`font-mono font-bold text-xs tabular-nums ${
                scope === 'internal' ? 'text-cyan-300' : 'text-amber-300'
              }`}
            >
              {formatCurrencyAmount(item.unitAmount || 0, item.currency)}
            </span>
          ) : cells.isPercent ? (
            <span className="font-mono text-[11px] font-semibold text-indigo-300">
              {item.unitAmount || 0}% من السعر
            </span>
          ) : (
            <span className="text-slate-600 font-mono">—</span>
          )}
        </td>
      </tr>
    );
  };

  return (
    <>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-bold text-white flex flex-wrap items-center gap-2">
            <Coins className="w-4 h-4 text-amber-400 shrink-0" />
            <span>جدول التكلفة التشغيلية المحفوظة</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950/70 text-emerald-300 border border-emerald-500/40 flex items-center gap-1">
              <Check className="w-3 h-3" />
              <span>
                {costProfiles.length > 1
                  ? `مربوط بـ ${costProfiles.length} ملفات تشغيل`
                  : 'مربوط بملف التكلفة التشغيلية'}
              </span>
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-950/60 text-amber-200 border border-amber-500/40 flex items-center gap-1">
              <Calendar className="w-3 h-3 text-amber-400" />
              <span>{formatCostProfileDateRange(activeCostProfile)}</span>
            </span>
            {activeCostProfile.profileName && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-cyan-950/60 text-cyan-200 border border-cyan-500/40">
                {activeCostProfile.profileName}
              </span>
            )}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            عرض بنود التكلفة الداخلية (صاحب النشاط) والخارجية (الشركاء) حسب مصري وأجنبي وعلى مستوى الرحلة بكل عملة.
          </p>
        </div>

        {onOpenOperationalCosts && (
          <button
            type="button"
            onClick={onOpenOperationalCosts}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-cyan-200 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>إدارة / إضافة ملف تشغيل</span>
          </button>
        )}
      </div>

      {/* Switcher when Activity/Trip has multiple dated operational cost profiles & shared indicator */}
      {(costProfiles.length > 1 || otherSharedEntities.length > 0) && (
        <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-3 space-y-2">
          {costProfiles.length > 1 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                <span>
                  ملفات التشغيل المرتبطة بـ {entityNoun} ({costProfiles.length}) — اختر الملف المطلوب عرضه:
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {costProfiles.map((prof) => {
                  const isSelected = prof.id === activeCostProfile.id;
                  const totalLinkedCount = getCostProfileLinkedEntities(prof).length;
                  return (
                    <button
                      key={prof.id}
                      type="button"
                      onClick={() => setSelectedCostProfileId(prof.id)}
                      className={`px-3 py-1.5 rounded-lg border text-[11px] transition-colors cursor-pointer flex items-center gap-1.5 ${
                        isSelected
                          ? 'bg-cyan-950/70 border-cyan-500 text-white font-bold'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <Calendar className="w-3 h-3 text-amber-400 shrink-0" />
                      <span className="font-mono">{formatCostProfileDateRange(prof)}</span>
                      {prof.profileName && (
                        <span className="text-cyan-300">· {prof.profileName}</span>
                      )}
                      <span className="text-[10px] text-slate-400">
                        ({prof.items.length} بنود)
                      </span>
                      {totalLinkedCount > 1 && (
                        <span className="text-[10px] text-emerald-300">
                          · {totalLinkedCount} منتجات
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {otherSharedEntities.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-emerald-200 pt-1 border-t border-slate-800/70 first:border-t-0 first:pt-0">
              <Link2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="text-slate-300 font-semibold">
                {currentEntityId
                  ? 'هذا الملف مشترك أيضاً مع:'
                  : 'الأنشطة والرحلات المشمولة بهذا الملف:'}
              </span>
              {otherSharedEntities.map((ref) => (
                <span
                  key={`${ref.entityType}:${ref.entityId}`}
                  className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-900 border border-emerald-500/30 text-emerald-200"
                >
                  {ref.entityType === 'trip' ? 'رحلة' : 'نشاط'}: {ref.entityName}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Passenger Count Inputs (مصري / أجنبي × فرد / طفل / رضيع) */}
      <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-white flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-emerald-400" />
            <span>أعداد الأفراد لحساب إجمالي أعمدة (مصري / أجنبي):</span>
          </span>
          <div className="flex flex-wrap items-center gap-3">
            {extraPaxAction}
            <span className="text-[11px] font-mono text-slate-400">
              إجمالي الأفراد: <strong className="text-white">{totalEnteredPax}</strong>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
          <div className="bg-slate-900/70 border border-slate-800 rounded-lg p-2.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-300">مصري</span>
              <span className="text-[10px] font-mono text-slate-400">
                العدد: {egPaxTotal}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { field: 'egAdult', label: 'فرد (بالغ)' },
                  { field: 'egChild', label: 'طفل' },
                  { field: 'egInfant', label: 'رضيع' }
                ] as const
              ).map((inp) => (
                <div key={inp.field}>
                  <label className="text-[10px] text-slate-400 block mb-0.5">
                    {inp.label}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={costPaxCounts[inp.field]}
                    onChange={(e) =>
                      setCostPaxCounts((prev) => ({
                        ...prev,
                        [inp.field]: Math.max(0, parseInt(e.target.value, 10) || 0)
                      }))
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-2 py-1 text-xs font-mono text-center text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-lg p-2.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-cyan-300">أجنبي</span>
              <span className="text-[10px] font-mono text-slate-400">
                العدد: {fgPaxTotal}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { field: 'fgAdult', label: 'فرد (بالغ)' },
                  { field: 'fgChild', label: 'طفل' },
                  { field: 'fgInfant', label: 'رضيع' }
                ] as const
              ).map((inp) => (
                <div key={inp.field}>
                  <label className="text-[10px] text-slate-400 block mb-0.5">
                    {inp.label}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={costPaxCounts[inp.field]}
                    onChange={(e) =>
                      setCostPaxCounts((prev) => ({
                        ...prev,
                        [inp.field]: Math.max(0, parseInt(e.target.value, 10) || 0)
                      }))
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-2 py-1 text-xs font-mono text-center text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {activeCostProfile.items.length === 0 ? (
        <div className="bg-slate-950/70 border border-dashed border-slate-800 rounded-xl p-4 text-center space-y-2">
          <p className="text-xs text-slate-400">
            ملف التكلفة مربوط لكنه لا يحتوي على بنود مسجلة بعد.
          </p>
          {onOpenOperationalCosts && (
            <button
              type="button"
              onClick={onOpenOperationalCosts}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة بنود في التكلفة التشغيلية</span>
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto border border-slate-800 rounded-xl bg-slate-950/70">
          <table className="w-full text-right text-xs border-collapse min-w-[980px]">
            <thead>
              <tr className="bg-slate-900 border-b border-slate-700 text-slate-200">
                <th rowSpan={2} className="px-3.5 py-3 font-bold text-xs w-[22%] align-middle">
                  البند
                </th>
                <th
                  colSpan={3}
                  className="px-3 py-2 font-bold text-xs text-emerald-300 border-r border-b border-slate-800 text-center bg-emerald-950/20"
                >
                  مصري ({egPaxTotal} شخص)
                </th>
                <th
                  colSpan={3}
                  className="px-3 py-2 font-bold text-xs text-cyan-300 border-r border-b border-slate-800 text-center bg-cyan-950/20"
                >
                  أجنبي ({fgPaxTotal} شخص)
                </th>
                <th
                  rowSpan={2}
                  className="px-3.5 py-3 font-bold text-xs text-amber-300 border-r border-slate-800 w-[15%] align-middle"
                >
                  على مستوى الرحلة
                  <span className="block text-[10px] font-normal text-slate-400 mt-0.5">
                    مبلغ ثابت للرحلة
                  </span>
                </th>
              </tr>
              <tr className="bg-slate-900/90 border-b border-slate-700 text-[11px] font-bold">
                <th className="px-2.5 py-2 border-r border-slate-800 text-emerald-200 w-[10.5%]">
                  فرد
                  <span className="block text-[10px] font-normal font-mono text-slate-400">
                    ({costPaxCounts.egAdult})
                  </span>
                </th>
                <th className="px-2.5 py-2 border-r border-slate-800 text-emerald-200 w-[10.5%]">
                  طفل
                  <span className="block text-[10px] font-normal font-mono text-slate-400">
                    ({costPaxCounts.egChild})
                  </span>
                </th>
                <th className="px-2.5 py-2 border-r border-slate-800 text-emerald-200 w-[10.5%]">
                  رضيع
                  <span className="block text-[10px] font-normal font-mono text-slate-400">
                    ({costPaxCounts.egInfant})
                  </span>
                </th>
                <th className="px-2.5 py-2 border-r border-slate-800 text-cyan-200 w-[10.5%]">
                  فرد
                  <span className="block text-[10px] font-normal font-mono text-slate-400">
                    ({costPaxCounts.fgAdult})
                  </span>
                </th>
                <th className="px-2.5 py-2 border-r border-slate-800 text-cyan-200 w-[10.5%]">
                  طفل
                  <span className="block text-[10px] font-normal font-mono text-slate-400">
                    ({costPaxCounts.fgChild})
                  </span>
                </th>
                <th className="px-2.5 py-2 border-r border-slate-800 text-cyan-200 w-[10.5%]">
                  رضيع
                  <span className="block text-[10px] font-normal font-mono text-slate-400">
                    ({costPaxCounts.fgInfant})
                  </span>
                </th>
              </tr>
            </thead>

            {/* الجزء الأول: داخلي */}
            <tbody>
              <tr className="bg-cyan-950/35 border-t border-b border-cyan-500/30">
                <td colSpan={8} className="px-3.5 py-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-cyan-300 flex items-center gap-1.5 text-xs">
                      <Fuel className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        الجزء الأول: داخلي — يخص صاحب النشاط ({internalItems.length})
                      </span>
                    </span>
                    <span className="text-[11px] font-mono text-cyan-200">
                      إجمالي الداخلي:{' '}
                      {formatMultiCurrencyTotals(internalSummary.grandTotals, '0')}
                    </span>
                  </div>
                </td>
              </tr>

              {internalItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-3.5 py-3 text-center text-[11px] text-slate-500"
                  >
                    لا توجد بنود تكلفة داخلية مسجلة في هذا الملف.
                  </td>
                </tr>
              ) : (
                internalItems.map((item) => renderCostRow(item, 'internal'))
              )}

              {/* إجمالي الجزء الأول (داخلي) */}
              <tr className="bg-cyan-950/20 border-t border-cyan-500/30 align-top">
                <td className="px-3.5 py-2.5 font-bold text-cyan-200 text-xs">
                  <div>إجمالي الجزء الأول (داخلي)</div>
                  <div className="text-[10px] font-mono font-semibold text-cyan-300 mt-0.5">
                    الإجمالي: {formatMultiCurrencyTotals(internalSummary.grandTotals, '0')}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                    مصري: {formatMultiCurrencyTotals(internalSummary.egTotals, '0')} · أجنبي:{' '}
                    {formatMultiCurrencyTotals(internalSummary.fgTotals, '0')}
                  </div>
                </td>
                <td className="px-2.5 py-2.5 border-r border-slate-800">
                  {renderTierSubtotalCell(
                    internalSummary.egAdultTotals,
                    costPaxCounts.egAdult,
                    'text-emerald-300'
                  )}
                </td>
                <td className="px-2.5 py-2.5 border-r border-slate-800">
                  {renderTierSubtotalCell(
                    internalSummary.egChildTotals,
                    costPaxCounts.egChild,
                    'text-emerald-300'
                  )}
                </td>
                <td className="px-2.5 py-2.5 border-r border-slate-800">
                  {renderTierSubtotalCell(
                    internalSummary.egInfantTotals,
                    costPaxCounts.egInfant,
                    'text-emerald-300'
                  )}
                </td>
                <td className="px-2.5 py-2.5 border-r border-slate-800">
                  {renderTierSubtotalCell(
                    internalSummary.fgAdultTotals,
                    costPaxCounts.fgAdult,
                    'text-cyan-300'
                  )}
                </td>
                <td className="px-2.5 py-2.5 border-r border-slate-800">
                  {renderTierSubtotalCell(
                    internalSummary.fgChildTotals,
                    costPaxCounts.fgChild,
                    'text-cyan-300'
                  )}
                </td>
                <td className="px-2.5 py-2.5 border-r border-slate-800">
                  {renderTierSubtotalCell(
                    internalSummary.fgInfantTotals,
                    costPaxCounts.fgInfant,
                    'text-cyan-300'
                  )}
                </td>
                <td className="px-3.5 py-2.5 border-r border-slate-800 font-mono font-bold text-xs text-cyan-300 tabular-nums">
                  {formatMultiCurrencyTotals(internalSummary.fixedTotals, '0')}
                </td>
              </tr>
            </tbody>

            {/* الجزء الثاني: خارجي */}
            <tbody>
              <tr className="bg-amber-950/35 border-t-2 border-b border-amber-500/30">
                <td colSpan={8} className="px-3.5 py-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-amber-300 flex items-center gap-1.5 text-xs">
                      <Truck className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        الجزء الثاني: خارجي — الشركاء ({externalItems.length})
                      </span>
                    </span>
                    <span className="text-[11px] font-mono text-amber-200">
                      إجمالي الخارجي:{' '}
                      {formatMultiCurrencyTotals(externalSummary.grandTotals, '0')}
                    </span>
                  </div>
                </td>
              </tr>

              {externalItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-3.5 py-3 text-center text-[11px] text-slate-500"
                  >
                    لا توجد بنود تكلفة خارجية أو حصص شركاء في هذا الملف.
                  </td>
                </tr>
              ) : (
                externalItems.map((item) => renderCostRow(item, 'external'))
              )}

              {/* إجمالي الجزء الثاني (خارجي) */}
              <tr className="bg-amber-950/20 border-t border-amber-500/30 align-top">
                <td className="px-3.5 py-2.5 font-bold text-amber-200 text-xs">
                  <div>إجمالي الجزء الثاني (خارجي)</div>
                  <div className="text-[10px] font-mono font-semibold text-amber-300 mt-0.5">
                    الإجمالي: {formatMultiCurrencyTotals(externalSummary.grandTotals, '0')}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                    مصري: {formatMultiCurrencyTotals(externalSummary.egTotals, '0')} · أجنبي:{' '}
                    {formatMultiCurrencyTotals(externalSummary.fgTotals, '0')}
                  </div>
                </td>
                <td className="px-2.5 py-2.5 border-r border-slate-800">
                  {renderTierSubtotalCell(
                    externalSummary.egAdultTotals,
                    costPaxCounts.egAdult,
                    'text-emerald-300'
                  )}
                </td>
                <td className="px-2.5 py-2.5 border-r border-slate-800">
                  {renderTierSubtotalCell(
                    externalSummary.egChildTotals,
                    costPaxCounts.egChild,
                    'text-emerald-300'
                  )}
                </td>
                <td className="px-2.5 py-2.5 border-r border-slate-800">
                  {renderTierSubtotalCell(
                    externalSummary.egInfantTotals,
                    costPaxCounts.egInfant,
                    'text-emerald-300'
                  )}
                </td>
                <td className="px-2.5 py-2.5 border-r border-slate-800">
                  {renderTierSubtotalCell(
                    externalSummary.fgAdultTotals,
                    costPaxCounts.fgAdult,
                    'text-cyan-300'
                  )}
                </td>
                <td className="px-2.5 py-2.5 border-r border-slate-800">
                  {renderTierSubtotalCell(
                    externalSummary.fgChildTotals,
                    costPaxCounts.fgChild,
                    'text-cyan-300'
                  )}
                </td>
                <td className="px-2.5 py-2.5 border-r border-slate-800">
                  {renderTierSubtotalCell(
                    externalSummary.fgInfantTotals,
                    costPaxCounts.fgInfant,
                    'text-cyan-300'
                  )}
                </td>
                <td className="px-3.5 py-2.5 border-r border-slate-800 font-mono font-bold text-xs text-amber-300 tabular-nums">
                  {formatMultiCurrencyTotals(externalSummary.fixedTotals, '0')}
                </td>
              </tr>
            </tbody>

            {/* الإجمالي العام الكلي */}
            <tfoot>
              <tr className="bg-slate-900 border-t-2 border-emerald-500/40 align-top">
                <td className="px-3.5 py-3 font-bold text-white text-xs">
                  الإجمالي العام (داخلي + خارجي)
                </td>
                <td className="px-2.5 py-3 border-r border-slate-800 font-mono font-bold text-xs text-emerald-300 tabular-nums">
                  {formatMultiCurrencyTotals(totalEgAdultAll, '0')}
                </td>
                <td className="px-2.5 py-3 border-r border-slate-800 font-mono font-bold text-xs text-emerald-300 tabular-nums">
                  {formatMultiCurrencyTotals(totalEgChildAll, '0')}
                </td>
                <td className="px-2.5 py-3 border-r border-slate-800 font-mono font-bold text-xs text-emerald-300 tabular-nums">
                  {formatMultiCurrencyTotals(totalEgInfantAll, '0')}
                </td>
                <td className="px-2.5 py-3 border-r border-slate-800 font-mono font-bold text-xs text-cyan-300 tabular-nums">
                  {formatMultiCurrencyTotals(totalFgAdultAll, '0')}
                </td>
                <td className="px-2.5 py-3 border-r border-slate-800 font-mono font-bold text-xs text-cyan-300 tabular-nums">
                  {formatMultiCurrencyTotals(totalFgChildAll, '0')}
                </td>
                <td className="px-2.5 py-3 border-r border-slate-800 font-mono font-bold text-xs text-cyan-300 tabular-nums">
                  {formatMultiCurrencyTotals(totalFgInfantAll, '0')}
                </td>
                <td className="px-3.5 py-3 border-r border-slate-800 font-mono font-bold text-xs text-amber-300 tabular-nums">
                  {formatMultiCurrencyTotals(totalFixed, '0')}
                </td>
              </tr>
              <tr className="bg-emerald-950/25 border-t border-slate-800">
                <td colSpan={8} className="px-3.5 py-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-300">
                      <span>
                        مصري ({egPaxTotal}):{' '}
                        <strong className="font-mono text-emerald-300 tabular-nums">
                          {formatMultiCurrencyTotals(totalEgAll, '0')}
                        </strong>
                      </span>
                      <span>
                        أجنبي ({fgPaxTotal}):{' '}
                        <strong className="font-mono text-cyan-300 tabular-nums">
                          {formatMultiCurrencyTotals(totalFgAll, '0')}
                        </strong>
                      </span>
                      <span>
                        إجمالي بالفرد ({totalEnteredPax} شخص):{' '}
                        <strong className="font-mono text-emerald-300 tabular-nums">
                          {formatMultiCurrencyTotals(totalPerPersonAll, '0')}
                        </strong>
                      </span>
                      <span>
                        على مستوى الرحلة:{' '}
                        <strong className="font-mono text-amber-300 tabular-nums">
                          {formatMultiCurrencyTotals(totalFixed, '0')}
                        </strong>
                      </span>
                    </div>
                    <div className="font-bold text-white">
                      الإجمالي النهائي الكلي:{' '}
                      <span className="font-mono text-sm text-emerald-300 tabular-nums">
                        {formatMultiCurrencyTotals(overallGrandTotal, '0')}
                      </span>
                    </div>
                  </div>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {/* Profile Notes & Policy Footer */}
      <div className="bg-slate-950/70 border border-slate-800/90 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <span>
            تاريخ ملف التشغيل:{' '}
            <strong className="font-mono text-amber-300">
              {formatCostProfileDateRange(activeCostProfile)}
            </strong>
          </span>
          <span>
            سياسة تسوية العربون:{' '}
            <strong className="text-slate-200">
              {activeCostProfile.depositSettlementMode === 'on_full_payment'
                ? 'تعليق صرف الشركاء حتى التحصيل الكامل'
                : 'صرف نسبي مع كل دفعة'}
            </strong>
          </span>
          {activeCostProfile.notes && activeCostProfile.notes.trim() && (
            <span>
              ملاحظات الملف:{' '}
              <strong className="text-slate-200">{activeCostProfile.notes}</strong>
            </span>
          )}
        </div>
        <span className="font-mono text-[10px] text-slate-500">
          آخر تحديث:{' '}
          {activeCostProfile.updatedAt
            ? activeCostProfile.updatedAt.slice(0, 10)
            : '—'}
        </span>
      </div>
    </>
  );
};
