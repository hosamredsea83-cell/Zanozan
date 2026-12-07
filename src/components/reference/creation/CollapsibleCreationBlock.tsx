import React from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface CollapsibleCreationBlockProps {
  title: React.ReactNode;
  subtitle?: string;
  icon?: React.ReactNode;
  summary?: React.ReactNode;
  headerActions?: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  hasError?: boolean;
  errorLabel?: string;
  children: React.ReactNode;
}

export const CollapsibleCreationBlock: React.FC<CollapsibleCreationBlockProps> = ({
  title,
  subtitle,
  icon,
  summary,
  headerActions,
  isOpen,
  onToggle,
  hasError = false,
  errorLabel = 'مطلوب',
  children
}) => {
  return (
    <div
      className={`bg-slate-900 border rounded-2xl overflow-visible transition-colors ${
        hasError ? 'border-rose-500/70' : 'border-slate-800'
      }`}
    >
      <div
        role="button"
        tabIndex={0}
        aria-expanded={isOpen}
        onClick={onToggle}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggle();
          }
        }}
        className={`px-5 py-3.5 flex items-center justify-between gap-3 cursor-pointer select-none hover:bg-slate-800/35 transition-colors ${
          isOpen ? 'rounded-t-2xl' : 'rounded-2xl'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {icon && <span className="shrink-0 flex items-center">{icon}</span>}
            <span className="text-sm sm:text-base font-bold text-white leading-snug">
              {title}
            </span>
          </div>
          {isOpen && subtitle && (
            <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>

        <div
          className="flex items-center gap-2 shrink-0 flex-wrap justify-end"
          onClick={(e) => e.stopPropagation()}
        >
          {hasError && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 border border-rose-500/40 text-rose-300">
              {errorLabel}
            </span>
          )}
          {summary && (
            <span
              onClick={onToggle}
              className="px-2.5 py-0.5 rounded-lg text-[11px] font-mono bg-slate-950 border border-slate-800 text-slate-300 cursor-pointer"
            >
              {summary}
            </span>
          )}
          {headerActions}
          <button
            type="button"
            onClick={onToggle}
            aria-label={isOpen ? 'طي القسم' : 'فتح القسم'}
            title={isOpen ? 'طي القسم' : 'فتح القسم'}
            className="w-7 h-7 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-cyan-300 flex items-center justify-center transition-colors cursor-pointer"
          >
            {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="p-5 pt-4 border-t border-slate-800/80 space-y-4 rounded-b-2xl">
          {children}
        </div>
      )}
    </div>
  );
};
