import React, { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Database,
  Download,
  FileJson,
  KeyRound,
  Layers,
  Lock,
  Search,
  Table2
} from 'lucide-react';
import {
  DATABASE_MODULE_LABELS,
  type DatabaseModuleGroup,
  exportUnifiedDatabaseSnapshot,
  generateSqlSchemaDdl,
  generateTableSqlDdl,
  type LocalTableSchemaDefinition,
  UNIFIED_LOCAL_DATABASE_SCHEMA
} from '../../db/localDatabaseSchema';
import { UNIFIED_DB_NAME, UNIFIED_DB_VERSION } from '../../db/unifiedLocalDb';

type SchemaViewTab = 'tables' | 'json' | 'sql';

async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const DatabaseSchemasView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SchemaViewTab>('tables');
  const [searchQuery, setSearchQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState<'all' | DatabaseModuleGroup>('all');
  const [expandedTableName, setExpandedTableName] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [exportingSnapshot, setExportingSnapshot] = useState(false);

  const moduleEntries = useMemo(
    () => Object.entries(DATABASE_MODULE_LABELS) as Array<[DatabaseModuleGroup, string]>,
    []
  );

  const filteredTables = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return UNIFIED_LOCAL_DATABASE_SCHEMA.filter((tbl) => {
      if (moduleFilter !== 'all' && tbl.moduleGroup !== moduleFilter) return false;
      if (!q) return true;
      return (
        tbl.tableName.toLowerCase().includes(q) ||
        tbl.descriptionAr.toLowerCase().includes(q) ||
        tbl.indexedDbStore.toLowerCase().includes(q) ||
        tbl.serverDomainOrRoute.toLowerCase().includes(q) ||
        tbl.indexes.some((idx) => idx.toLowerCase().includes(q))
      );
    });
  }, [moduleFilter, searchQuery]);

  const fullJsonText = useMemo(
    () =>
      JSON.stringify(
        {
          databaseName: UNIFIED_DB_NAME,
          schemaVersion: UNIFIED_DB_VERSION,
          readOnlyNotice: 'Read-only schema definition snapshot exported from SanoSa Platform',
          tablesCount: filteredTables.length,
          tables: filteredTables
        },
        null,
        2
      ),
    [filteredTables]
  );

  const fullSqlText = useMemo(() => generateSqlSchemaDdl(filteredTables), [filteredTables]);

  const triggerCopy = async (id: string, text: string) => {
    const ok = await copyTextSafely(text);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2500);
    }
  };

  const handleExportSnapshot = async (mode: 'copy' | 'download') => {
    if (exportingSnapshot) return;
    setExportingSnapshot(true);
    try {
      const snapshot = await exportUnifiedDatabaseSnapshot();
      const json = JSON.stringify(snapshot, null, 2);
      if (mode === 'copy') {
        await triggerCopy('full-snapshot', json);
      } else {
        const dateStamp = new Date().toISOString().split('T')[0];
        downloadTextFile(
          `sanosa-local-db-snapshot-${dateStamp}.json`,
          json,
          'application/json;charset=utf-8'
        );
        setCopiedId('download-snapshot');
        setTimeout(() => setCopiedId((prev) => (prev === 'download-snapshot' ? null : prev)), 2500);
      }
    } finally {
      setExportingSnapshot(false);
    }
  };

  const getTableJsonText = (tbl: LocalTableSchemaDefinition) => JSON.stringify(tbl, null, 2);

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header Banner (Read-Only Notice + Export Actions) */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 sm:p-6 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
                <Database className="w-5 h-5" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-white">
                مخططات قاعدة البيانات الموحّدة
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-cyan-500/30 text-cyan-300 text-xs font-semibold">
                <Lock className="w-3.5 h-3.5" />
                <span>للقراءة والنسخ فقط · بدون تعديل</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
              استعراض مرجعي لكافة جداول قاعدة البيانات المحلية ومفاتيح الربط والفهارس ومسارات المزامنة
              مع الخادم المدمج، مع إمكانية نسخ المخطط بصيغة JSON أو SQL DDL أو تصدير نسخة كاملة
              للتهيئة عند الربط بقاعدة بيانات حقيقية مستقبلاً.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleExportSnapshot('copy')}
              disabled={exportingSnapshot}
              className="px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {copiedId === 'full-snapshot' ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-cyan-400" />
              )}
              <span>
                {copiedId === 'full-snapshot'
                  ? 'تم نسخ لقطة البيانات'
                  : 'نسخ لقطة البيانات الكاملة'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void handleExportSnapshot('download')}
              disabled={exportingSnapshot}
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {copiedId === 'download-snapshot' ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>
                {exportingSnapshot ? 'جاري التجهيز...' : 'تحميل نسخة القاعدة (Snapshot JSON)'}
              </span>
            </button>
          </div>
        </div>

        {/* Summary Metadata Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5 pt-5 border-t border-slate-800/80">
          <div className="rounded-xl bg-slate-950/80 border border-slate-800 px-3.5 py-3">
            <div className="text-[11px] text-slate-400">إجمالي الجداول الموثّقة</div>
            <div className="text-lg font-bold font-mono text-cyan-300 mt-0.5">
              {UNIFIED_LOCAL_DATABASE_SCHEMA.length} جدول
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/80 border border-slate-800 px-3.5 py-3">
            <div className="text-[11px] text-slate-400">نطاقات البيانات</div>
            <div className="text-lg font-bold font-mono text-blue-300 mt-0.5">
              {moduleEntries.length} مجموعات
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/80 border border-slate-800 px-3.5 py-3">
            <div className="text-[11px] text-slate-400">اسم قاعدة IndexedDB</div>
            <div className="text-sm sm:text-base font-bold font-mono text-white mt-1 truncate">
              {UNIFIED_DB_NAME}
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/80 border border-slate-800 px-3.5 py-3">
            <div className="text-[11px] text-slate-400">إصدار المخطط المحلي</div>
            <div className="text-lg font-bold font-mono text-emerald-300 mt-0.5">
              v{UNIFIED_DB_VERSION}
            </div>
          </div>
        </div>
      </div>

      {/* Controls: View Tabs + Search + Module Filter */}
      <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          {/* Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('tables')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'tables'
                  ? 'bg-cyan-600/20 text-cyan-300 border border-cyan-500/40'
                  : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-700'
              }`}
            >
              <Table2 className="w-4 h-4" />
              <span>عرض الجداول والفهارس ({filteredTables.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('json')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'json'
                  ? 'bg-cyan-600/20 text-cyan-300 border border-cyan-500/40'
                  : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-700'
              }`}
            >
              <FileJson className="w-4 h-4" />
              <span>مخطط JSON (للقراءة والنسخ)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('sql')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'sql'
                  ? 'bg-cyan-600/20 text-cyan-300 border border-cyan-500/40'
                  : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-700'
              }`}
            >
              <Code2 className="w-4 h-4" />
              <span>مخطط SQL DDL (PostgreSQL / Cloud SQL)</span>
            </button>
          </div>

          {/* Search & Module Group Filter */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث باسم الجدول أو الوصف أو الفهرس..."
                className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl pr-9 pl-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none"
              />
            </div>

            <select
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value as 'all' | DatabaseModuleGroup)}
              className="bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none"
            >
              <option value="all">
                كل المجموعات ({UNIFIED_LOCAL_DATABASE_SCHEMA.length})
              </option>
              {moduleEntries.map(([groupKey, groupLabel]) => {
                const count = UNIFIED_LOCAL_DATABASE_SCHEMA.filter(
                  (t) => t.moduleGroup === groupKey
                ).length;
                return (
                  <option key={groupKey} value={groupKey}>
                    {groupLabel} ({count})
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Tab 1: Structured Table List */}
        {activeTab === 'tables' && (
          <div className="space-y-3">
            {filteredTables.length === 0 ? (
              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-8 text-center text-xs text-slate-400">
                لا توجد جداول مطابقة لعبارة البحث الحالية.
              </div>
            ) : (
              filteredTables.map((tbl) => {
                const isExpanded = expandedTableName === tbl.tableName;
                const tableSql = generateTableSqlDdl(tbl);
                const tableJson = getTableJsonText(tbl);

                return (
                  <div
                    key={tbl.tableName}
                    className="rounded-xl bg-slate-950/90 border border-slate-800 hover:border-slate-700 transition-colors overflow-hidden"
                  >
                    <div className="p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-bold text-cyan-300">
                            {tbl.tableName}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-blue-500/15 border border-blue-500/30 text-blue-300 text-[10px] font-semibold">
                            {DATABASE_MODULE_LABELS[tbl.moduleGroup]}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-300 font-mono text-[10px]">
                            <KeyRound className="w-3 h-3" />
                            <span>PK: {tbl.primaryKey}</span>
                          </span>
                        </div>

                        <p className="text-xs text-slate-300">{tbl.descriptionAr}</p>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400 pt-0.5">
                          <span className="flex items-center gap-1">
                            <Layers className="w-3 h-3 text-slate-500" />
                            <span>IndexedDB Store:</span>
                            <code className="font-mono text-slate-200">{tbl.indexedDbStore}</code>
                          </span>
                          <span>
                            Server Route:{' '}
                            <code className="font-mono text-cyan-400">
                              {tbl.serverDomainOrRoute}
                            </code>
                          </span>
                          {tbl.indexes.length > 0 && (
                            <span>
                              Indexes:{' '}
                              <code className="font-mono text-emerald-300">
                                {tbl.indexes.join(', ')}
                              </code>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            void triggerCopy(`json:${tbl.tableName}`, tableJson)
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedId === `json:${tbl.tableName}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-cyan-400" />
                          )}
                          <span>نسخ JSON</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void triggerCopy(`sql:${tbl.tableName}`, tableSql)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedId === `sql:${tbl.tableName}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-blue-400" />
                          )}
                          <span>نسخ SQL</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedTableName(isExpanded ? null : tbl.tableName)
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-blue-600/15 hover:bg-blue-600/25 border border-blue-500/30 text-blue-300 text-[11px] font-semibold cursor-pointer"
                        >
                          {isExpanded ? 'إخفاء المعاينة' : 'معاينة DDL'}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-slate-800 bg-slate-950 p-4 grid grid-cols-1 lg:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <div className="text-[11px] font-bold text-blue-300">
                            SQL DDL (PostgreSQL / Cloud SQL)
                          </div>
                          <pre
                            dir="ltr"
                            className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-[11px] font-mono text-slate-200 overflow-x-auto select-all"
                          >
                            {tableSql}
                          </pre>
                        </div>
                        <div className="space-y-1.5">
                          <div className="text-[11px] font-bold text-cyan-300">
                            Schema Definition (JSON)
                          </div>
                          <pre
                            dir="ltr"
                            className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-[11px] font-mono text-slate-200 overflow-x-auto select-all"
                          >
                            {tableJson}
                          </pre>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Tab 2: Full JSON Schema Read-Only View */}
        {activeTab === 'json' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/80 border border-slate-800 rounded-xl px-4 py-2.5">
              <span className="text-xs text-slate-300">
                معاينة JSON للقراءة فقط ({filteredTables.length} جدول)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void triggerCopy('all-json', fullJsonText)}
                  className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedId === 'all-json' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedId === 'all-json' ? 'تم النسخ!' : 'نسخ الكل (JSON)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      'sanosa-database-schema.json',
                      fullJsonText,
                      'application/json;charset=utf-8'
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تنزيل .json</span>
                </button>
              </div>
            </div>

            <pre
              dir="ltr"
              className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 max-h-[600px] overflow-auto select-all leading-relaxed"
            >
              {fullJsonText}
            </pre>
          </div>
        )}

        {/* Tab 3: Full SQL DDL Schema Read-Only View */}
        {activeTab === 'sql' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/80 border border-slate-800 rounded-xl px-4 py-2.5">
              <span className="text-xs text-slate-300">
                أوامر إنشاء الجداول والفهارس بصيغة PostgreSQL / Cloud SQL ({filteredTables.length}{' '}
                جدول)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void triggerCopy('all-sql', fullSqlText)}
                  className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedId === 'all-sql' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedId === 'all-sql' ? 'تم النسخ!' : 'نسخ الكل (SQL)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      'sanosa-database-schema.sql',
                      fullSqlText,
                      'text/sql;charset=utf-8'
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تنزيل .sql</span>
                </button>
              </div>
            </div>

            <pre
              dir="ltr"
              className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-blue-100 max-h-[600px] overflow-auto select-all leading-relaxed"
            >
              {fullSqlText}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
