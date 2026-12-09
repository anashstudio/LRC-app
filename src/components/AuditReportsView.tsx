import React, { useState } from 'react';
import { Search, Download } from 'lucide-react';
import { BookLoanRecord, ChangeEventItem } from '../types';
import * as XLSX from 'xlsx';

interface AuditReportsViewProps {
  bookLoans: BookLoanRecord[];
  pamphletChanges: ChangeEventItem[];
}

export const AuditReportsView: React.FC<AuditReportsViewProps> = ({
  bookLoans,
  pamphletChanges,
}) => {
  const [filterType, setFilterType] = useState<'ALL' | 'BOOK' | 'PAMPHLET'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const combinedLogs = [
    ...pamphletChanges.map((c) => ({
      id: c.id,
      itemType: 'PAMPHLET' as const,
      action: c.type === 'NEW_BORROW' ? 'امانت جزوه' : c.type === 'RETURNED' ? 'عودت جزوه' : 'ویرایش جزوه',
      title: c.pamphletTitle,
      personnelName: c.fullName,
      personnelId: c.personnelId,
      date: c.borrowDate || c.timestamp,
      status: c.type === 'RETURNED' ? 'عودت داده شده' : 'امانت داده شده',
      isReturn: c.type === 'RETURNED',
    })),
    ...bookLoans.map((b) => ({
      id: b.id,
      itemType: 'BOOK' as const,
      action: b.status === 'RETURNED' ? 'عودت کتاب' : 'امانت کتاب',
      title: b.bookTitle,
      personnelName: b.personnelName,
      personnelId: b.personnelId,
      date: b.borrowDate,
      status: b.status === 'RETURNED' ? 'عودت داده شده' : b.status === 'OVERDUE' ? 'دارای تاخیر' : 'امانت فعال',
      isReturn: b.status === 'RETURNED',
    })),
  ];

  const filtered = combinedLogs.filter((item) => {
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.personnelName.toLowerCase().includes(q) ||
      item.personnelId.toLowerCase().includes(q);
    if (filterType === 'BOOK') return matchesSearch && item.itemType === 'BOOK';
    if (filterType === 'PAMPHLET') return matchesSearch && item.itemType === 'PAMPHLET';
    return matchesSearch;
  });

  const exportReport = () => {
    const data = [
      ['نوع منبع', 'عملیات', 'عنوان', 'نام پرسنل', 'کد پرسنلی', 'تاریخ', 'وضعیت'],
      ...filtered.map((i) => [
        i.itemType === 'BOOK' ? 'کتاب' : 'جزوه',
        i.action,
        i.title,
        i.personnelName,
        i.personnelId,
        i.date,
        i.status,
      ]),
    ];
    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'گزارش امانات');
    XLSX.writeFile(wb, 'گزارش_جامع_امانات.xlsx');
  };

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="جستجو در عنوان، نام پرسنل یا کد پرسنلی..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full min-h-[42px] pl-3 pr-9 py-2 text-xs bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 rounded-lg border border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <button
            type="button"
            onClick={exportReport}
            className="min-h-[40px] flex items-center justify-center gap-1.5 bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-xs font-medium px-4 py-2 rounded-lg whitespace-nowrap cursor-pointer"
          >
            <Download size={14} />
            <span>خروجی اکسل گزارش</span>
          </button>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
          {(
            [
              { id: 'ALL', label: `همه (${combinedLogs.length.toLocaleString('fa-IR')})` },
              { id: 'PAMPHLET', label: 'جزوات' },
              { id: 'BOOK', label: 'کتاب‌ها' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                filterType === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-xs">هیچ سابقه‌ای یافت نشد.</div>
        ) : (
          <>
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((item, idx) => (
                <div key={`${item.id}-${idx}`} className="p-4 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{item.title}</div>
                    <span
                      className={`text-xs font-medium shrink-0 ${
                        item.isReturn
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5 tabular-nums">
                    <span>{item.action}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.personnelName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{item.personnelId}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.date}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-right text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 font-semibold">
                    <th className="py-3 px-4 w-24">منبع</th>
                    <th className="py-3 px-4 w-28">عملیات</th>
                    <th className="py-3 px-4">عنوان</th>
                    <th className="py-3 px-4">نام پرسنل</th>
                    <th className="py-3 px-4 w-28">کد پرسنلی</th>
                    <th className="py-3 px-4 w-28">تاریخ</th>
                    <th className="py-3 px-4 w-32">وضعیت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filtered.map((item, idx) => (
                    <tr key={`${item.id}-${idx}`} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                        {item.itemType === 'BOOK' ? 'کتاب' : 'جزوه'}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-800 dark:text-slate-200">{item.action}</td>
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">{item.title}</td>
                      <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{item.personnelName}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {item.personnelId}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400">{item.date}</td>
                      <td
                        className={`py-3 px-4 font-medium ${
                          item.isReturn
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {item.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
