import React from 'react';
import { Globe } from 'lucide-react';

export interface SharedBilingualNameDescBlockProps {
  title?: string;
  entityNoun?: string;
  nameAr: string;
  summaryAr?: string;
  descriptionAr: string;
  onChangeNameAr: (value: string) => void;
  onChangeSummaryAr?: (value: string) => void;
  onChangeDescriptionAr: (value: string) => void;
  nameArLabel?: string;
  summaryArLabel?: string;
  descriptionArLabel?: string;
  nameArPlaceholder?: string;
  summaryArPlaceholder?: string;
  descriptionArPlaceholder?: string;
  nameArRequired?: boolean;
  descriptionArRequired?: boolean;
  nameArError?: boolean;
  descriptionArError?: boolean;
  summaryRows?: number;
  descriptionRows?: number;
  variant?: 'card' | 'embedded';
  className?: string;
}

/**
 * بلوك إدخال الاسم والوصف المختصر والوصف الكامل الموحّد.
 */
export const SharedBilingualNameDescBlock: React.FC<SharedBilingualNameDescBlockProps> = ({
  title = 'الاسم والوصف',
  nameAr,
  summaryAr = '',
  descriptionAr,
  onChangeNameAr,
  onChangeSummaryAr,
  onChangeDescriptionAr,
  nameArLabel = 'الاسم',
  summaryArLabel = 'الوصف المختصر',
  descriptionArLabel = 'الوصف الكامل',
  nameArPlaceholder = 'أدخل الاسم...',
  summaryArPlaceholder = 'أدخل وصفاً مختصراً يظهر أسفل الاسم في البطاقة...',
  descriptionArPlaceholder = 'أدخل الوصف الكامل بالتفصيل...',
  nameArRequired = true,
  descriptionArRequired = false,
  nameArError = false,
  descriptionArError = false,
  summaryRows = 2,
  descriptionRows = 4,
  variant = 'card',
  className = ''
}) => {
  const cleanTitle = title
    .replace(/\s*\(بالعربية والإنجليزية\)/g, '')
    .replace(/\s*\(بالعربي والإنجليزي\)/g, '');
  const cleanNameLabel = nameArLabel.replace(/\s*بالعربي(ة)?/g, '');
  const cleanDescLabel = descriptionArLabel.replace(/\s*بالعربي(ة)?/g, '');

  const innerContent = (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
          <Globe className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>{cleanTitle}</span>
        </h3>
        <span className="text-[11px] text-slate-400">
          تُعرض هذه النصوص مباشرة في بطاقة النشاط للعميل
        </span>
      </div>

      <div className="space-y-3.5">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-300 block">
            {cleanNameLabel} {nameArRequired && <span className="text-rose-400">*</span>}
          </label>
          <input
            type="text"
            required={nameArRequired}
            placeholder={nameArPlaceholder}
            value={nameAr}
            onChange={(e) => onChangeNameAr(e.target.value)}
            className={`w-full bg-slate-950 border rounded-lg px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors ${
              nameArError ? 'border-rose-500/70' : 'border-slate-800'
            }`}
          />
        </div>

        {onChangeSummaryAr && (
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 block">
              {summaryArLabel}
            </label>
            <textarea
              rows={summaryRows}
              placeholder={summaryArPlaceholder}
              value={summaryAr}
              onChange={(e) => onChangeSummaryAr(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs md:text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 leading-relaxed"
            />
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-300 block">
            {cleanDescLabel}{' '}
            {descriptionArRequired && <span className="text-rose-400">*</span>}
          </label>
          <textarea
            rows={descriptionRows}
            placeholder={descriptionArPlaceholder}
            value={descriptionAr}
            onChange={(e) => onChangeDescriptionAr(e.target.value)}
            className={`w-full bg-slate-950 border rounded-lg p-3 text-xs md:text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 leading-relaxed ${
              descriptionArError ? 'border-rose-500/70' : 'border-slate-800'
            }`}
          />
        </div>
      </div>
    </div>
  );

  if (variant === 'embedded') {
    return <div className={className}>{innerContent}</div>;
  }

  return (
    <div className={`bg-slate-900 border border-slate-800 rounded-2xl p-5 ${className}`}>
      {innerContent}
    </div>
  );
};
