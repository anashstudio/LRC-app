import React, { useState } from 'react';
import {
  Search,
  Plus,
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileDown,
  FileSpreadsheet,
  X,
} from 'lucide-react';
import { BookLoanRecord, PersonnelProfile, BookItem } from '../types';
import * as XLSX from 'xlsx';
import { downloadBlankLoanTemplate } from '../utils/excelHelper';

interface LibraryLoansViewProps {
  bookLoans: BookLoanRecord[];
  personnel: PersonnelProfile[];
  books: BookItem[];
  onAddLoan: (personnelId: string, bookId: string, borrowDate: string, dueDate: string) => void;
  onReturnLoan: (loanId: string) => void;
  showModalExternal?: boolean;
  onCloseModalExternal?: () => void;
  onOpenModalExternal?: () => void;
}

export const LibraryLoansView: React.FC<LibraryLoansViewProps> = ({
  bookLoans,
  personnel,
  books,
  onAddLoan,
  onReturnLoan,
  showModalExternal,
  onCloseModalExternal,
  onOpenModalExternal,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'OVERDUE' | 'RETURNED'>('ALL');
  const [internalModal, setInternalModal] = useState(false);

  const isModalOpen = showModalExternal !== undefined ? showModalExternal : internalModal;
  const openModal = () => (onOpenModalExternal ? onOpenModalExternal() : setInternalModal(true));
  const closeModal = () => (onCloseModalExternal ? onCloseModalExternal() : setInternalModal(false));

  const availableBooks = books.filter((b) => b.availableCopies > 0);
  const [selectedPersonnelId, setSelectedPersonnelId] = useState(personnel[0]?.personnelId || '');
  const [selectedBookId, setSelectedBookId] = useState(availableBooks[0]?.id || books[0]?.id || '');
  const [borrowDate, setBorrowDate] = useState('1403/07/01');
  const [dueDate, setDueDate] = useState('1403/07/30');

  const filteredLoans = bookLoans.filter((loan) => {
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      loan.bookTitle.toLowerCase().includes(q) ||
      loan.personnelName.toLowerCase().includes(q) ||
      loan.personnelId.toLowerCase().includes(q);

    if (statusFilter === 'ALL') return matchesSearch;
    return matchesSearch && loan.status === statusFilter;
  });

  const handleSubmitNewLoan = (e: React.FormEvent) => {
    e.preventDefault();
    const targetPerson = selectedPersonnelId || personnel[0]?.personnelId;
    const targetBook = selectedBookId || availableBooks[0]?.id;
    if (!targetPerson || !targetBook) return;
    onAddLoan(targetPerson, targetBook, borrowDate, dueDate);
    closeModal();
  };

  const exportLoansList = () => {
    const data = [
      ['کد کتاب', 'عنوان کتاب', 'شماره پرسنلی', 'نام پرسنل', 'تاریخ امانت', 'مهلت عودت', 'تاریخ تحویل', 'وضعیت'],
      ...bookLoans.map((l) => [
        l.bookId,
        l.bookTitle,
        l.personnelId,
        l.personnelName,
        l.borrowDate,
        l.dueDate,
        l.returnDate || '—',
        l.status === 'ACTIVE' ? 'در دست امانت' : l.status === 'OVERDUE' ? 'دارای تاخیر' : 'عودت داده شده',
      ]),
    ];

    const ws = XLSX.utils.aoa_to_sheet(data);
    ws['!cols'] = [{ wch: 12 }, { wch: 30 }, { wch: 14 }, { wch: 24 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 14 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'امانات کتاب');
    XLSX.writeFile(wb, 'فهرست_امانات_کتابخانه.xlsx');
  };

  const renderStatus = (loan: BookLoanRecord) => {
    if (loan.status === 'RETURNED') {
      return (
        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
          <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
          <span>عودت شد {loan.returnDate ? `(${loan.returnDate})` : ''}</span>
        </span>
      );
    }
    if (loan.status === 'OVERDUE') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
          <AlertTriangle size={14} className="shrink-0" />
          <span>دارای تاخیر</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
        <Clock size={14} className="shrink-0" />
        <span>در دست امانت</span>
      </span>
    );
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="جستجو در عنوان کتاب، نام پرسنل یا کد..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full min-h-[42px] pl-3 pr-9 py-2 text-xs bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 rounded-lg border border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => downloadBlankLoanTemplate()}
              className="min-h-[40px] flex items-center gap-1.5 text-xs bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown size={14} />
              <span>قالب اکسل</span>
            </button>

            <button
              type="button"
              onClick={exportLoansList}
              className="min-h-[40px] flex items-center gap-1.5 text-xs bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet size={14} />
              <span>خروجی اکسل</span>
            </button>

            <button
              type="button"
              onClick={openModal}
              className="min-h-[40px] flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-4 py-2 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus size={15} />
              <span>ثبت امانت جدید</span>
            </button>
          </div>
        </div>

        {/* Segmented Filter */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
          {(
            [
              { id: 'ALL', label: `همه (${bookLoans.length.toLocaleString('fa-IR')})` },
              {
                id: 'ACTIVE',
                label: `در امانت (${bookLoans.filter((l) => l.status === 'ACTIVE').length.toLocaleString('fa-IR')})`,
              },
              {
                id: 'OVERDUE',
                label: `تاخیر (${bookLoans.filter((l) => l.status === 'OVERDUE').length.toLocaleString('fa-IR')})`,
              },
              {
                id: 'RETURNED',
                label: `عودت‌شده (${bookLoans.filter((l) => l.status === 'RETURNED').length.toLocaleString('fa-IR')})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Data Container */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {filteredLoans.length === 0 ? (
          <div className="p-10 text-center text-slate-500 dark:text-slate-400 text-xs space-y-2">
            <p>هیچ سابقه امانتی با این مشخصات یافت نشد.</p>
            <button
              type="button"
              onClick={openModal}
              className="text-blue-600 font-medium hover:underline cursor-pointer"
            >
              ثبت اولین امانت کتاب
            </button>
          </div>
        ) : (
          <>
            {/* Mobile Tap List */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {filteredLoans.map((loan) => {
                const isReturned = loan.status === 'RETURNED';
                return (
                  <div key={loan.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                        {loan.bookTitle}
                      </h3>
                      {renderStatus(loan)}
                    </div>

                    <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5 tabular-nums">
                      <span className="text-slate-700 dark:text-slate-200 font-medium">{loan.personnelName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{loan.personnelId}</span>
                      <span aria-hidden="true">·</span>
                      <span>امانت: {loan.borrowDate}</span>
                      <span aria-hidden="true">·</span>
                      <span className={loan.status === 'OVERDUE' ? 'text-amber-700 dark:text-amber-400 font-medium' : ''}>
                        مهلت: {loan.dueDate}
                      </span>
                    </div>

                    {!isReturned && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => onReturnLoan(loan.id)}
                          className="w-full min-h-[44px] bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-medium rounded-xl transition-colors cursor-pointer"
                        >
                          ثبت عودت کتاب
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop High-Density Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-right text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 font-semibold">
                    <th className="py-3 px-4">عنوان کتاب</th>
                    <th className="py-3 px-4">امانت‌گیرنده</th>
                    <th className="py-3 px-4 w-28">کد پرسنلی</th>
                    <th className="py-3 px-4 w-28">تاریخ امانت</th>
                    <th className="py-3 px-4 w-28">مهلت عودت</th>
                    <th className="py-3 px-4 w-36">وضعیت</th>
                    <th className="py-3 px-4 w-32 text-left">اقدام</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredLoans.map((loan) => {
                    const isReturned = loan.status === 'RETURNED';
                    return (
                      <tr key={loan.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">{loan.bookTitle}</td>
                        <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{loan.personnelName}</td>
                        <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                          {loan.personnelId}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                          {loan.borrowDate}
                        </td>
                        <td
                          className={`py-3 px-4 font-mono tabular-nums ${
                            loan.status === 'OVERDUE' ? 'text-amber-700 dark:text-amber-400 font-semibold' : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {loan.dueDate}
                        </td>
                        <td className="py-3 px-4">{renderStatus(loan)}</td>
                        <td className="py-3 px-4 text-left">
                          {!isReturned ? (
                            <button
                              type="button"
                              onClick={() => onReturnLoan(loan.id)}
                              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-900 hover:text-white hover:border-slate-900 dark:hover:bg-blue-600 dark:hover:border-blue-600 text-slate-700 dark:text-slate-200 font-medium transition-colors whitespace-nowrap cursor-pointer"
                            >
                              ثبت عودت
                            </button>
                          ) : (
                            <span className="text-slate-400">تکمیل شده</span>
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

      {/* Add Book Loan Modal / Mobile Bottom Sheet */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4 z-50">
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 w-full max-w-lg p-5 pb-safe">
            <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">ثبت امانت کتاب</h3>
              <button
                type="button"
                onClick={closeModal}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
                aria-label="بستن"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitNewLoan} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1.5 font-medium">پرسنل امانت‌گیرنده</label>
                <select
                  value={selectedPersonnelId}
                  onChange={(e) => setSelectedPersonnelId(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600 text-xs"
                >
                  {personnel.map((p) => (
                    <option key={p.personnelId} value={p.personnelId}>
                      {p.fullName} · {p.personnelId} ({p.department})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1.5 font-medium">کتاب (دارای موجودی)</label>
                <select
                  value={selectedBookId}
                  onChange={(e) => setSelectedBookId(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600 text-xs"
                >
                  {availableBooks.length === 0 ? (
                    <option disabled>هیچ کتابی موجود نیست</option>
                  ) : (
                    availableBooks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title} ({b.availableCopies} نسخه موجود)
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1.5 font-medium">تاریخ امانت</label>
                  <input
                    type="text"
                    value={borrowDate}
                    onChange={(e) => setBorrowDate(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono tabular-nums text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1.5 font-medium">مهلت بازگشت</label>
                  <input
                    type="text"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono tabular-nums text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={closeModal}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={availableBooks.length === 0}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium disabled:opacity-50 cursor-pointer"
                >
                  ثبت امانت
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
