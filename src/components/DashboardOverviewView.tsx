import React from 'react';
import {
  Users,
  BookMarked,
  BookOpen,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileSpreadsheet,
  Sliders,
  Camera,
  Settings,
} from 'lucide-react';
import {
  AppModuleTab,
  PersonnelProfile,
  BookItem,
  BookLoanRecord,
  PamphletMasterItem,
  AnalysisSummary,
} from '../types';

interface DashboardOverviewViewProps {
  personnel: PersonnelProfile[];
  books: BookItem[];
  bookLoans: BookLoanRecord[];
  pamphlets: PamphletMasterItem[];
  pamphletSummary: AnalysisSummary;
  onNavigateTab: (tab: AppModuleTab) => void;
  onReturnBookLoan: (loanId: string) => void;
  onOpenScanner: () => void;
}

export const DashboardOverviewView: React.FC<DashboardOverviewViewProps> = ({
  personnel,
  books,
  bookLoans,
  pamphlets,
  pamphletSummary,
  onNavigateTab,
  onReturnBookLoan,
  onOpenScanner,
}) => {
  const activeBookLoansCount = bookLoans.filter(
    (l) => l.status === 'ACTIVE' || l.status === 'OVERDUE'
  ).length;
  const overdueBookLoans = bookLoans.filter((l) => l.status === 'OVERDUE');
  const totalBooksInventory = books.reduce((acc, b) => acc + b.totalCopies, 0);
  const totalAvailableBooks = books.reduce((acc, b) => acc + b.availableCopies, 0);
  const totalPamphletCopies = pamphlets.reduce((acc, p) => acc + p.totalCopies, 0);

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onNavigateTab('loans')}
          className="text-right bg-white dark:bg-slate-900 p-4 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">امانت فعال کتاب</span>
            <BookOpen size={16} className="text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {activeBookLoansCount.toLocaleString('fa-IR')}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 mt-1 block">جلد در دست امانت</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('pamphlets_diff')}
          className="text-right bg-white dark:bg-slate-900 p-4 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">امانت فعال جزوه</span>
            <BookMarked size={16} className="text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {pamphletSummary.currentActiveLoans.toLocaleString('fa-IR')}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 mt-1 block tabular-nums">
            از کل {pamphletSummary.totalHistoricalLoans.toLocaleString('fa-IR')} امانت ثبت‌شده
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('loans')}
          className="text-right bg-white dark:bg-slate-900 p-4 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">تاخیر در عودت</span>
            <AlertTriangle
              size={16}
              className={overdueBookLoans.length > 0 ? 'text-amber-600' : 'text-slate-400'}
            />
          </div>
          <div
            className={`text-2xl font-bold tabular-nums ${
              overdueBookLoans.length > 0
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {overdueBookLoans.length.toLocaleString('fa-IR')}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 mt-1 block">
            {overdueBookLoans.length > 0 ? 'نیازمند پیگیری' : 'بدون تاخیر'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('personnel')}
          className="text-right bg-white dark:bg-slate-900 p-4 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">پرسنل و اعضا</span>
            <Users size={16} className="text-slate-600 dark:text-slate-400" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {personnel.length.toLocaleString('fa-IR')}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 mt-1 block">نفر در بانک اطلاعات</span>
        </button>
      </div>

      {/* Main Operational Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Overdue / Actionable Loans */}
        <section className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">موارد دارای تاخیر عودت</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('loans')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <span>همه امانات</span>
              <ArrowLeft size={13} />
            </button>
          </div>

          {overdueBookLoans.length > 0 ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {overdueBookLoans.map((loan) => (
                <div
                  key={loan.id}
                  className="p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {loan.bookTitle}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-1.5 tabular-nums">
                      <span>{loan.personnelName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{loan.personnelId}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-700 dark:text-amber-400 font-medium">مهلت: {loan.dueDate}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onReturnBookLoan(loan.id)}
                    className="min-h-[40px] px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    ثبت عودت
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-xs flex flex-col items-center gap-2">
              <CheckCircle2 size={22} className="text-emerald-600" />
              <span>تمام کتاب‌های امانتی در مهلت مجاز هستند.</span>
            </div>
          )}
        </section>

        {/* Inventory & Quick Access */}
        <section className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">وضعیت مخازن و دسترسی سریع</h2>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            <button
              type="button"
              onClick={onOpenScanner}
              className="w-full text-right p-4 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors min-h-[56px] cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Camera size={18} />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">ثبت کتاب از روی عکس</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    عکسبرداری با دوربین موبایل یا انتخاب تصویر و استخراج مشخصات
                  </div>
                </div>
              </div>
              <ArrowLeft size={16} className="text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('catalog')}
              className="w-full text-right p-4 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors min-h-[56px] cursor-pointer"
            >
              <div>
                <div className="text-sm font-medium text-slate-900 dark:text-slate-100">کاتالوگ کتاب‌ها و جزوات</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {totalAvailableBooks.toLocaleString('fa-IR')} جلد موجود از {totalBooksInventory.toLocaleString('fa-IR')} جلد
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  {pamphlets.length.toLocaleString('fa-IR')} عنوان جزوه ({totalPamphletCopies.toLocaleString('fa-IR')} نسخه)
                </div>
              </div>
              <ArrowLeft size={16} className="text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('pamphlets_diff')}
              className="w-full text-right p-4 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors min-h-[56px] cursor-pointer"
            >
              <div>
                <div className="text-sm font-medium text-slate-900 dark:text-slate-100">پایش اکسل جزوات</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {pamphletSummary.newBorrowsCount.toLocaleString('fa-IR')} امانت جدید
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  {pamphletSummary.newReturnsCount.toLocaleString('fa-IR')} عودت شناسایی‌شده
                </div>
              </div>
              <ArrowLeft size={16} className="text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('reports')}
              className="w-full text-right p-4 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors min-h-[56px] cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <FileSpreadsheet size={18} className="text-slate-500 dark:text-slate-400 shrink-0" />
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">گزارش جامع سوابق امانت</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    جستجو در تاریخچه کتاب‌ها و جزوات و دریافت خروجی اکسل
                  </div>
                </div>
              </div>
              <ArrowLeft size={16} className="text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('schema')}
              className="w-full text-right p-4 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors min-h-[56px] cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Sliders size={18} className="text-slate-500 dark:text-slate-400 shrink-0" />
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">مدیریت ستون‌ها و قالب‌های اکسل</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    تنظیم فیلدهای سفارشی و دریافت پکیج قالب‌های خام
                  </div>
                </div>
              </div>
              <ArrowLeft size={16} className="text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('settings')}
              className="w-full text-right p-4 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors min-h-[56px] cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Settings size={18} className="text-slate-500 dark:text-slate-400 shrink-0" />
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">تنظیمات ظاهر، هاست و اندروید</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    تغییر رنگ و تم، دانلود بسته هاست، بروزرسانی و خروجی گیت‌هاب اندروید
                  </div>
                </div>
              </div>
              <ArrowLeft size={16} className="text-slate-400 shrink-0" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
