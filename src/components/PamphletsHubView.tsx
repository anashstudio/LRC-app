import React, { useState } from 'react';
import {
  Search,
  Plus,
  CheckCircle2,
  BookPlus,
  FileSpreadsheet,
  FileDown,
  GitCompare,
  Upload,
  RotateCcw,
  TrendingUp,
  X,
} from 'lucide-react';
import { PamphletRecord, ChangeEventItem, AnalysisSummary } from '../types';
import { downloadBlankPamphletDiffTemplate } from '../utils/excelHelper';

interface PamphletsHubViewProps {
  baselineRecords: PamphletRecord[];
  currentRecords: PamphletRecord[];
  baselineFileName: string;
  currentFileName: string;
  changes: ChangeEventItem[];
  summary: AnalysisSummary;
  onTriggerBaselineUpload: () => void;
  onTriggerCurrentUpload: () => void;
  onLoadDemo: () => void;
  onReturnPamphlet: (personnelId: string) => void;
  onBorrowPamphlet: (personnelId: string, pamphletTitle: string, borrowDate: string) => void;
  onAddPersonnelToSheet: (fullName: string, personnelId: string, pamphletTitle?: string, borrowDate?: string) => void;
  onExportExcel: () => void;
}

export const PamphletsHubView: React.FC<PamphletsHubViewProps> = ({
  baselineRecords,
  currentRecords,
  baselineFileName,
  currentFileName,
  changes,
  summary,
  onTriggerBaselineUpload,
  onTriggerCurrentUpload,
  onLoadDemo,
  onReturnPamphlet,
  onBorrowPamphlet,
  onAddPersonnelToSheet,
  onExportExcel,
}) => {
  const [subTab, setSubTab] = useState<'LIVE_TABLE' | 'EXCEL_DIFF'>('LIVE_TABLE');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'ACTIVE' | 'FREE'>('ALL');
  const [diffFilter, setDiffFilter] = useState<'ALL' | 'NEW_BORROW' | 'RETURNED'>('ALL');

  // Inline / Modal assign pamphlet
  const [assigningPerson, setAssigningPerson] = useState<PamphletRecord | null>(null);
  const [newPamphletTitle, setNewPamphletTitle] = useState('');
  const [newBorrowDate, setNewBorrowDate] = useState('1403/07/01');

  // Add person modal
  const [showAddPersonModal, setShowAddPersonModal] = useState(false);
  const [newPersonName, setNewPersonName] = useState('');
  const [newPersonId, setNewPersonId] = useState('');
  const [initialPamphlet, setInitialPamphlet] = useState('');

  const filteredRecords = currentRecords.filter((r) => {
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      r.fullName.toLowerCase().includes(q) ||
      r.personnelId.toLowerCase().includes(q) ||
      r.pamphletTitle.toLowerCase().includes(q);
    const hasLoan = Boolean(r.pamphletTitle && r.pamphletTitle.trim());
    if (filterStatus === 'ACTIVE') return matchesSearch && hasLoan;
    if (filterStatus === 'FREE') return matchesSearch && !hasLoan;
    return matchesSearch;
  });

  const filteredChanges = changes.filter((c) => {
    if (diffFilter === 'ALL') return true;
    return c.type === diffFilter;
  });

  const handleConfirmAssign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigningPerson || !newPamphletTitle.trim()) return;
    onBorrowPamphlet(assigningPerson.personnelId, newPamphletTitle.trim(), newBorrowDate);
    setAssigningPerson(null);
    setNewPamphletTitle('');
  };

  const handleCreateNewPerson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPersonName.trim() || !newPersonId.trim()) return;
    onAddPersonnelToSheet(
      newPersonName.trim(),
      newPersonId.trim(),
      initialPamphlet.trim(),
      initialPamphlet.trim() ? newBorrowDate : ''
    );
    setShowAddPersonModal(false);
    setNewPersonName('');
    setNewPersonId('');
    setInitialPamphlet('');
  };

  const baselineLoansCount = baselineRecords.filter((r) => r.pamphletTitle?.trim()).length;
  const currentLoansCount = currentRecords.filter((r) => r.pamphletTitle?.trim()).length;

  return (
    <div className="space-y-4">
      {/* Compact Summary Strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">امانت فعال جزوه</div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {summary.currentActiveLoans.toLocaleString('fa-IR')}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">کل امانت‌های تاریخی</div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {summary.totalHistoricalLoans.toLocaleString('fa-IR')}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">تغییرات فایل</div>
          <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 mt-1.5 tabular-nums">
            <span className="text-emerald-700 dark:text-emerald-400">{summary.newBorrowsCount.toLocaleString('fa-IR')} جدید</span>
            <span className="mx-1.5 text-slate-300 dark:text-slate-700">/</span>
            <span className="text-amber-700 dark:text-amber-400">{summary.newReturnsCount.toLocaleString('fa-IR')} عودت</span>
          </div>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-xl w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setSubTab('LIVE_TABLE')}
            className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              subTab === 'LIVE_TABLE'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            جدول زنده امانت جزوات
          </button>
          <button
            type="button"
            onClick={() => setSubTab('EXCEL_DIFF')}
            className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              subTab === 'EXCEL_DIFF'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            مقایسه دو فایل اکسل ({changes.length.toLocaleString('fa-IR')})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => downloadBlankPamphletDiffTemplate()}
            className="min-h-[38px] flex items-center gap-1.5 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-medium whitespace-nowrap cursor-pointer"
          >
            <FileDown size={14} />
            <span>قالب اکسل</span>
          </button>
          <button
            type="button"
            onClick={onExportExcel}
            className="min-h-[38px] flex items-center gap-1.5 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-medium whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet size={14} />
            <span>ذخیره اکسل</span>
          </button>
        </div>
      </div>

      {subTab === 'LIVE_TABLE' ? (
        <div className="space-y-4">
          {/* Filter & Add Toolbar */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="جستجو در نام، شماره پرسنلی یا عنوان جزوه..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full min-h-[42px] pl-3 pr-9 py-2 text-xs bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 rounded-lg border border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowAddPersonModal(true)}
                className="min-h-[40px] flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-4 py-2 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus size={15} />
                <span>افزودن پرسنل به لیست</span>
              </button>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
              {(
                [
                  { id: 'ALL', label: `همه (${currentRecords.length.toLocaleString('fa-IR')})` },
                  {
                    id: 'ACTIVE',
                    label: `دارای جزوه (${currentRecords.filter((r) => r.pamphletTitle?.trim()).length.toLocaleString('fa-IR')})`,
                  },
                  {
                    id: 'FREE',
                    label: `آزاد (${currentRecords.filter((r) => !r.pamphletTitle?.trim()).length.toLocaleString('fa-IR')})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterStatus(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    filterStatus === tab.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Live List & Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            {filteredRecords.length === 0 ? (
              <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-xs">
                موردی مطابق جستجو یافت نشد.
              </div>
            ) : (
              <>
                {/* Mobile Cards */}
                <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredRecords.map((item) => {
                    const hasLoan = Boolean(item.pamphletTitle && item.pamphletTitle.trim());
                    return (
                      <div key={item.id || item.personnelId} className="p-4 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.fullName}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                              کد پرسنلی: {item.personnelId}
                              {hasLoan && item.borrowDate ? ` · ${item.borrowDate}` : ''}
                            </div>
                          </div>
                          <span
                            className={`text-xs font-medium ${
                              hasLoan ? 'text-amber-700 dark:text-amber-400' : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {hasLoan ? 'در امانت' : 'آزاد'}
                          </span>
                        </div>

                        {hasLoan && (
                          <div className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 rounded-lg">
                            {item.pamphletTitle}
                          </div>
                        )}

                        <div className="pt-1">
                          {hasLoan ? (
                            <button
                              type="button"
                              onClick={() => onReturnPamphlet(item.personnelId)}
                              className="w-full min-h-[44px] bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-medium rounded-xl transition-colors cursor-pointer"
                            >
                              ثبت عودت جزوه
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setAssigningPerson(item);
                                setNewPamphletTitle('');
                              }}
                              className="w-full min-h-[44px] border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-medium rounded-xl transition-colors cursor-pointer"
                            >
                              امانت دادن جزوه
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-right text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 font-semibold">
                        <th className="py-3 px-4">نام و نام خانوادگی</th>
                        <th className="py-3 px-4 w-28">شماره پرسنلی</th>
                        <th className="py-3 px-4">عنوان جزوه</th>
                        <th className="py-3 px-4 w-28">تاریخ امانت</th>
                        <th className="py-3 px-4 w-28">وضعیت</th>
                        <th className="py-3 px-4 w-40 text-left">اقدام</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredRecords.map((item) => {
                        const hasLoan = Boolean(item.pamphletTitle && item.pamphletTitle.trim());
                        return (
                          <tr key={item.id || item.personnelId} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                            <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">{item.fullName}</td>
                            <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                              {item.personnelId}
                            </td>
                            <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                              {hasLoan ? (
                                item.pamphletTitle
                              ) : (
                                <span className="text-slate-400 dark:text-slate-600">—</span>
                              )}
                            </td>
                            <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                              {item.borrowDate || '—'}
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`text-xs font-medium ${
                                  hasLoan ? 'text-amber-700 dark:text-amber-400' : 'text-slate-400 dark:text-slate-500'
                                }`}
                              >
                                {hasLoan ? 'در امانت' : 'تسویه / آزاد'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-left">
                              {hasLoan ? (
                                <button
                                  type="button"
                                  onClick={() => onReturnPamphlet(item.personnelId)}
                                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-900 dark:hover:bg-slate-700 hover:text-white hover:border-slate-900 text-slate-700 dark:text-slate-200 font-medium transition-colors whitespace-nowrap cursor-pointer"
                                >
                                  ثبت عودت
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAssigningPerson(item);
                                    setNewPamphletTitle('');
                                  }}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-medium transition-colors whitespace-nowrap cursor-pointer"
                                >
                                  <BookPlus size={13} />
                                  <span>امانت جزوه</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        /* Excel Diff Sub-Tab */
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <GitCompare size={16} className="text-blue-600 dark:text-blue-400" />
                <span>مقایسه فایل اکسل مبنا و نسخه جدید</span>
              </div>
              <button
                type="button"
                onClick={onLoadDemo}
                className="text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw size={13} />
                <span>بارگذاری نمونه تستی</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">فایل مبنا (قبلی)</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5 font-mono">{baselineFileName}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                    {baselineRecords.length.toLocaleString('fa-IR')} نفر ·{' '}
                    {baselineLoansCount.toLocaleString('fa-IR')} جزوه امانت
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onTriggerBaselineUpload}
                  className="min-h-[40px] px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload size={14} />
                  <span>انتخاب فایل</span>
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">فایل جدید (فعلی)</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5 font-mono">{currentFileName}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                    {currentRecords.length.toLocaleString('fa-IR')} نفر ·{' '}
                    {currentLoansCount.toLocaleString('fa-IR')} جزوه امانت
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onTriggerCurrentUpload}
                  className="min-h-[40px] px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-medium text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload size={14} />
                  <span>بارگذاری اکسل</span>
                </button>
              </div>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              پاک شدن عنوان جزوه از سطر یک پرسنل در فایل جدید به عنوان «عودت» و افزودن عنوان جدید به عنوان «امانت جدید» شناسایی می‌شود.
            </p>
          </div>

          {/* Changes Feed */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">تغییرات شناسایی‌شده</h3>
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {(
                  [
                    { id: 'ALL', label: `همه (${changes.length.toLocaleString('fa-IR')})` },
                    { id: 'NEW_BORROW', label: `امانت جدید (${summary.newBorrowsCount.toLocaleString('fa-IR')})` },
                    { id: 'RETURNED', label: `عودت (${summary.newReturnsCount.toLocaleString('fa-IR')})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDiffFilter(tab.id)}
                    className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                      diffFilter === tab.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredChanges.length === 0 ? (
              <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-xs">
                هیچ تغییری با فیلتر انتخابی یافت نشد.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredChanges.map((change) => {
                  const isNew = change.type === 'NEW_BORROW';
                  const isReturn = change.type === 'RETURNED';
                  return (
                    <div key={change.id} className="p-4 flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 shrink-0">
                          {isNew ? (
                            <TrendingUp size={16} className="text-emerald-600 dark:text-emerald-400" />
                          ) : isReturn ? (
                            <CheckCircle2 size={16} className="text-amber-600 dark:text-amber-400" />
                          ) : (
                            <GitCompare size={16} className="text-blue-600 dark:text-blue-400" />
                          )}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                            {change.fullName}
                            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono mr-2 tabular-nums">
                              · {change.personnelId}
                            </span>
                          </div>
                          <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">{change.description}</div>
                          <div className="text-xs text-slate-400 dark:text-slate-500 mt-1 flex items-center gap-2 tabular-nums">
                            <span className={isNew ? 'text-emerald-700 dark:text-emerald-400 font-medium' : isReturn ? 'text-amber-700 dark:text-amber-400 font-medium' : 'text-blue-700 dark:text-blue-400 font-medium'}>
                              {isNew ? 'امانت جدید' : isReturn ? 'عودت جزوه' : 'ویرایش'}
                            </span>
                            {change.borrowDate && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{change.borrowDate}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Assign Pamphlet Bottom-Sheet / Modal */}
      {assigningPerson && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4 z-50">
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 w-full max-w-md p-5 pb-safe">
            <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                امانت جزوه به {assigningPerson.fullName}
              </h3>
              <button
                type="button"
                onClick={() => setAssigningPerson(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleConfirmAssign} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1.5 font-medium">عنوان یا کد جزوه</label>
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="مثلاً: جزوه فیزیک ۲ - کد ۴۰۵"
                  value={newPamphletTitle}
                  onChange={(e) => setNewPamphletTitle(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs"
                />
              </div>
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1.5 font-medium">تاریخ امانت</label>
                <input
                  type="text"
                  value={newBorrowDate}
                  onChange={(e) => setNewBorrowDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono tabular-nums text-xs"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setAssigningPerson(null)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium cursor-pointer"
                >
                  ثبت امانت
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Personnel to Sheet Modal */}
      {showAddPersonModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4 z-50">
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 w-full max-w-md p-5 pb-safe">
            <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">افزودن پرسنل به لیست جزوات</h3>
              <button
                type="button"
                onClick={() => setShowAddPersonModal(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateNewPerson} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1.5 font-medium">نام و نام خانوادگی</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: کامران رسولی"
                  value={newPersonName}
                  onChange={(e) => setNewPersonName(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs"
                />
              </div>
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1.5 font-medium">شماره پرسنلی</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: 1450"
                  value={newPersonId}
                  onChange={(e) => setNewPersonId(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono tabular-nums text-xs"
                />
              </div>
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1.5 font-medium">جزوه امانت داده‌شده (اختیاری)</label>
                <input
                  type="text"
                  placeholder="در صورت نداشتن، خالی بگذارید"
                  value={initialPamphlet}
                  onChange={(e) => setInitialPamphlet(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddPersonModal(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium cursor-pointer"
                >
                  ثبت در لیست
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
