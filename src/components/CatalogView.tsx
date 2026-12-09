import React, { useState, useRef } from 'react';
import {
  Search,
  Plus,
  FileSpreadsheet,
  Sliders,
  FileDown,
  Upload,
  Camera,
  X,
  Pencil,
  Trash2,
} from 'lucide-react';
import { BookItem, PamphletMasterItem, CustomFieldDefinition } from '../types';
import * as XLSX from 'xlsx';
import {
  downloadBlankBookTemplate,
  downloadBlankPamphletTemplate,
  parseBooksExcelFile,
  parsePamphletsExcelFile,
} from '../utils/excelHelper';

interface CatalogViewProps {
  books: BookItem[];
  pamphlets: PamphletMasterItem[];
  customFields: CustomFieldDefinition[];
  onAddBook: (book: Omit<BookItem, 'id'>) => void;
  onUpdateBook: (book: BookItem) => void;
  onDeleteBook: (bookId: string) => void;
  onBulkAddBooks: (books: Omit<BookItem, 'id'>[]) => void;
  onAddPamphlet: (pamphlet: Omit<PamphletMasterItem, 'id' | 'borrowedCount'>) => void;
  onUpdatePamphlet: (pamphlet: PamphletMasterItem) => void;
  onDeletePamphlet: (pamphletId: string) => void;
  onBulkAddPamphlets: (pamphlets: Omit<PamphletMasterItem, 'id' | 'borrowedCount'>[]) => void;
  onOpenSchema: () => void;
  onOpenScanner: () => void;
  onShowToast: (msg: string) => void;
}

export const CatalogView: React.FC<CatalogViewProps> = ({
  books,
  pamphlets,
  customFields,
  onAddBook,
  onUpdateBook,
  onDeleteBook,
  onBulkAddBooks,
  onAddPamphlet,
  onUpdatePamphlet,
  onDeletePamphlet,
  onBulkAddPamphlets,
  onOpenSchema,
  onOpenScanner,
  onShowToast,
}) => {
  const [catalogType, setCatalogType] = useState<'BOOKS' | 'PAMPHLETS'>('BOOKS');
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [showAddBookModal, setShowAddBookModal] = useState(false);
  const [showAddPamphletModal, setShowAddPamphletModal] = useState(false);

  const bookFileInputRef = useRef<HTMLInputElement>(null);
  const pamphletFileInputRef = useRef<HTMLInputElement>(null);

  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [editingPamphletId, setEditingPamphletId] = useState<string | null>(null);

  // Book form state
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [publisher, setPublisher] = useState('');
  const [category, setCategory] = useState('فناوری اطلاعات و مهندسی');
  const [totalCopies, setTotalCopies] = useState(3);
  const [availableCopies, setAvailableCopies] = useState(3);
  const [shelfLocation, setShelfLocation] = useState('قفسه A-01');
  const [customValues, setCustomValues] = useState<Record<string, string>>({});

  // Pamphlet form state
  const [pamCode, setPamCode] = useState('');
  const [pamTitle, setPamTitle] = useState('');
  const [pamInstructor, setPamInstructor] = useState('');
  const [pamCategory, setPamCategory] = useState('علوم پایه و مهندسی');
  const [pamPages, setPamPages] = useState(100);
  const [pamCopies, setPamCopies] = useState(5);
  const [pamBorrowed, setPamBorrowed] = useState(0);

  const bookFields = customFields.filter((f) => f.targetEntity === 'BOOK');
  const categories = Array.from(new Set(books.map((b) => b.category)));

  const filteredBooks = books.filter((b) => {
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      b.title.toLowerCase().includes(q) ||
      b.code.toLowerCase().includes(q) ||
      b.author.toLowerCase().includes(q);
    const matchesCat = categoryFilter === 'ALL' || b.category === categoryFilter;
    return matchesSearch && matchesCat;
  });

  const filteredPamphlets = pamphlets.filter((p) => {
    const q = searchTerm.trim().toLowerCase();
    return (
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.code.toLowerCase().includes(q) ||
      p.instructorOrAuthor.toLowerCase().includes(q)
    );
  });

  const openNewBookModal = () => {
    setEditingBookId(null);
    setCode('');
    setTitle('');
    setAuthor('');
    setPublisher('');
    setCategory('فناوری اطلاعات و مهندسی');
    setTotalCopies(3);
    setAvailableCopies(3);
    setShelfLocation('قفسه A-01');
    setCustomValues({});
    setShowAddBookModal(true);
  };

  const openEditBookModal = (book: BookItem) => {
    setEditingBookId(book.id);
    setCode(book.code);
    setTitle(book.title);
    setAuthor(book.author);
    setPublisher(book.publisher);
    setCategory(book.category);
    setTotalCopies(book.totalCopies);
    setAvailableCopies(book.availableCopies);
    setShelfLocation(book.shelfLocation);
    setCustomValues({ ...(book.customValues || {}) });
    setShowAddBookModal(true);
  };

  const openNewPamphletModal = () => {
    setEditingPamphletId(null);
    setPamCode('');
    setPamTitle('');
    setPamInstructor('');
    setPamCategory('علوم پایه و مهندسی');
    setPamPages(100);
    setPamCopies(5);
    setPamBorrowed(0);
    setShowAddPamphletModal(true);
  };

  const openEditPamphletModal = (pam: PamphletMasterItem) => {
    setEditingPamphletId(pam.id);
    setPamCode(pam.code);
    setPamTitle(pam.title);
    setPamInstructor(pam.instructorOrAuthor);
    setPamCategory(pam.category);
    setPamPages(pam.pageCount);
    setPamCopies(pam.totalCopies);
    setPamBorrowed(pam.borrowedCount);
    setShowAddPamphletModal(true);
  };

  const handleCreateBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !code.trim()) return;
    const total = Math.max(1, Number(totalCopies) || 1);
    const payload = {
      code: code.trim(),
      title: title.trim(),
      author: author.trim() || 'نامشخص',
      publisher: publisher.trim() || 'نامشخص',
      category: category.trim() || 'عمومی',
      totalCopies: total,
      availableCopies: editingBookId ? Math.min(total, Math.max(0, Number(availableCopies) || 0)) : total,
      shelfLocation: shelfLocation.trim() || 'قفسه عمومی',
      customValues: { ...customValues },
    };

    if (editingBookId) {
      onUpdateBook({ id: editingBookId, ...payload });
    } else {
      onAddBook(payload);
    }
    setShowAddBookModal(false);
    setEditingBookId(null);
  };

  const handleCreatePamphlet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pamTitle.trim() || !pamCode.trim()) return;
    const total = Math.max(1, Number(pamCopies) || 1);
    if (editingPamphletId) {
      onUpdatePamphlet({
        id: editingPamphletId,
        code: pamCode.trim(),
        title: pamTitle.trim(),
        instructorOrAuthor: pamInstructor.trim() || 'نامشخص',
        category: pamCategory.trim() || 'عمومی',
        pageCount: Math.max(1, Number(pamPages) || 1),
        totalCopies: total,
        borrowedCount: Math.min(total, Math.max(0, Number(pamBorrowed) || 0)),
      });
    } else {
      onAddPamphlet({
        code: pamCode.trim(),
        title: pamTitle.trim(),
        instructorOrAuthor: pamInstructor.trim() || 'نامشخص',
        category: pamCategory.trim() || 'عمومی',
        pageCount: Math.max(1, Number(pamPages) || 1),
        totalCopies: total,
      });
    }
    setShowAddPamphletModal(false);
    setEditingPamphletId(null);
  };

  const handleImportBooks = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const result = parseBooksExcelFile(buffer, customFields);
      if (result.books.length > 0) {
        onBulkAddBooks(result.books);
        onShowToast(`${result.books.length.toLocaleString('fa-IR')} عنوان کتاب با موفقیت وارد شد.`);
      } else {
        onShowToast(result.errors[0] || 'هیچ کتاب معتبری در فایل یافت نشد.');
      }
    } catch {
      onShowToast('خطا در خواندن فایل اکسل کتاب‌ها.');
    } finally {
      if (e.target) e.target.value = '';
    }
  };

  const handleImportPamphlets = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const result = parsePamphletsExcelFile(buffer);
      if (result.pamphlets.length > 0) {
        onBulkAddPamphlets(result.pamphlets);
        onShowToast(`${result.pamphlets.length.toLocaleString('fa-IR')} عنوان جزوه با موفقیت وارد شد.`);
      } else {
        onShowToast(result.errors[0] || 'هیچ جزوه معتبری در فایل یافت نشد.');
      }
    } catch {
      onShowToast('خطا در خواندن فایل اکسل جزوات.');
    } finally {
      if (e.target) e.target.value = '';
    }
  };

  const exportCurrentCatalog = () => {
    if (catalogType === 'BOOKS') {
      const data = [
        ['کد کتاب', 'عنوان کتاب', 'نویسنده', 'ناشر', 'موضوع', 'کل موجودی', 'موجود در قفسه', 'محل قفسه', ...bookFields.map((f) => f.label)],
        ...books.map((b) => [
          b.code,
          b.title,
          b.author,
          b.publisher,
          b.category,
          b.totalCopies,
          b.availableCopies,
          b.shelfLocation,
          ...bookFields.map((f) => b.customValues?.[f.key] || ''),
        ]),
      ];
      const ws = XLSX.utils.aoa_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'کتاب‌ها');
      XLSX.writeFile(wb, 'کاتالوگ_کتابخانه.xlsx');
    } else {
      const data = [
        ['کد جزوه', 'عنوان جزوه', 'مدرس / گردآورنده', 'دسته‌بندی', 'تعداد صفحه', 'کل نسخه', 'در امانت'],
        ...pamphlets.map((p) => [
          p.code,
          p.title,
          p.instructorOrAuthor,
          p.category,
          p.pageCount,
          p.totalCopies,
          p.borrowedCount,
        ]),
      ];
      const ws = XLSX.utils.aoa_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'جزوات');
      XLSX.writeFile(wb, 'مخزن_جزوات_آموزشی.xlsx');
    }
  };

  return (
    <div className="space-y-4">
      <input type="file" ref={bookFileInputRef} accept=".xlsx,.xls" onChange={handleImportBooks} className="hidden" />
      <input type="file" ref={pamphletFileInputRef} accept=".xlsx,.xls" onChange={handleImportPamphlets} className="hidden" />

      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-xl w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setCatalogType('BOOKS')}
            className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
              catalogType === 'BOOKS'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            کتاب‌ها ({books.length.toLocaleString('fa-IR')})
          </button>
          <button
            type="button"
            onClick={() => setCatalogType('PAMPHLETS')}
            className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
              catalogType === 'PAMPHLETS'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            جزوات آموزشی ({pamphlets.length.toLocaleString('fa-IR')})
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onOpenSchema}
            className="min-h-[38px] flex items-center gap-1.5 text-xs bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-medium whitespace-nowrap cursor-pointer"
          >
            <Sliders size={14} />
            <span>ستون‌های سفارشی</span>
          </button>

          <button
            type="button"
            onClick={() =>
              catalogType === 'BOOKS' ? downloadBlankBookTemplate(customFields) : downloadBlankPamphletTemplate()
            }
            className="min-h-[38px] flex items-center gap-1.5 text-xs bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-medium whitespace-nowrap cursor-pointer"
          >
            <FileDown size={14} />
            <span>قالب اکسل</span>
          </button>

          <button
            type="button"
            onClick={() =>
              catalogType === 'BOOKS' ? bookFileInputRef.current?.click() : pamphletFileInputRef.current?.click()
            }
            className="min-h-[38px] flex items-center gap-1.5 text-xs bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-medium whitespace-nowrap cursor-pointer"
          >
            <Upload size={14} />
            <span>ورود اکسل</span>
          </button>

          <button
            type="button"
            onClick={exportCurrentCatalog}
            className="min-h-[38px] flex items-center gap-1.5 text-xs bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-medium whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet size={14} />
            <span>خروجی</span>
          </button>

          {catalogType === 'BOOKS' && (
            <button
              type="button"
              onClick={onOpenScanner}
              className="min-h-[38px] flex items-center gap-1.5 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-medium px-3.5 py-1.5 rounded-lg whitespace-nowrap cursor-pointer"
            >
              <Camera size={14} />
              <span>ثبت با عکس</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => (catalogType === 'BOOKS' ? openNewBookModal() : openNewPamphletModal())}
            className="min-h-[38px] flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-4 py-1.5 rounded-lg whitespace-nowrap cursor-pointer"
          >
            <Plus size={15} />
            <span>{catalogType === 'BOOKS' ? 'ثبت کتاب' : 'ثبت جزوه'}</span>
          </button>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder={catalogType === 'BOOKS' ? 'جستجو در عنوان، کد یا نویسنده کتاب...' : 'جستجو در عنوان جزوه، کد یا استاد...'}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full min-h-[42px] pl-3 pr-9 py-2 text-xs bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 rounded-lg border border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        {catalogType === 'BOOKS' && (
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="min-h-[42px] px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
          >
            <option value="ALL">همه موضوعات</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Catalog Content */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {catalogType === 'BOOKS' ? (
          filteredBooks.length === 0 ? (
            <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-xs">هیچ کتابی یافت نشد.</div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
                {filteredBooks.map((b) => (
                  <div key={b.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{b.title}</div>
                      <span
                        className={`text-xs font-semibold tabular-nums shrink-0 ${
                          b.availableCopies > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {b.availableCopies.toLocaleString('fa-IR')} از {b.totalCopies.toLocaleString('fa-IR')}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-slate-700 dark:text-slate-300">{b.code}</span>
                      <span aria-hidden="true">·</span>
                      <span>{b.author}</span>
                      <span aria-hidden="true">·</span>
                      <span>{b.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{b.shelfLocation}</span>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => openEditBookModal(b)}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Pencil size={13} />
                        <span>ویرایش</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteBook(b.id)}
                        className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-right text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 font-semibold">
                      <th className="py-3 px-4 w-24">کد</th>
                      <th className="py-3 px-4">عنوان کتاب</th>
                      <th className="py-3 px-4">نویسنده</th>
                      <th className="py-3 px-4">موضوع</th>
                      <th className="py-3 px-4 w-28">موجودی</th>
                      <th className="py-3 px-4 w-28">قفسه</th>
                      {bookFields.map((f) => (
                        <th key={f.id} className="py-3 px-4 whitespace-nowrap">
                          {f.label}
                        </th>
                      ))}
                      <th className="py-3 px-4 w-24 text-left">اقدام</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredBooks.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="py-3 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">{b.code}</td>
                        <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">{b.title}</td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{b.author}</td>
                        <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{b.category}</td>
                        <td
                          className={`py-3 px-4 font-mono tabular-nums font-semibold ${
                            b.availableCopies > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {b.availableCopies} / {b.totalCopies}
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-300 font-mono">{b.shelfLocation}</td>
                        {bookFields.map((f) => (
                          <td key={f.id} className="py-3 px-4 text-slate-600 dark:text-slate-300 font-mono whitespace-nowrap">
                            {b.customValues?.[f.key] || f.defaultValue || '—'}
                          </td>
                        ))}
                        <td className="py-3 px-4 text-left whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditBookModal(b)}
                              title="ویرایش مشخصات کتاب"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 cursor-pointer"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteBook(b.id)}
                              title="حذف کتاب"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )
        ) : filteredPamphlets.length === 0 ? (
          <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-xs">هیچ جزوه‌ای یافت نشد.</div>
        ) : (
          <>
            {/* Mobile Pamphlet Cards */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {filteredPamphlets.map((p) => (
                <div key={p.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{p.title}</div>
                    <span className="text-xs font-medium text-blue-700 dark:text-blue-400 tabular-nums shrink-0">
                      {p.borrowedCount.toLocaleString('fa-IR')} از {p.totalCopies.toLocaleString('fa-IR')} امانت
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-slate-700 dark:text-slate-300">{p.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{p.instructorOrAuthor}</span>
                    <span aria-hidden="true">·</span>
                    <span>{p.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{p.pageCount.toLocaleString('fa-IR')} صفحه</span>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openEditPamphletModal(p)}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Pencil size={13} />
                      <span>ویرایش</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePamphlet(p.id)}
                      className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Pamphlet Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-right text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 font-semibold">
                    <th className="py-3 px-4 w-28">کد جزوه</th>
                    <th className="py-3 px-4">عنوان جزوه</th>
                    <th className="py-3 px-4">استاد / مدرس</th>
                    <th className="py-3 px-4">دسته‌بندی</th>
                    <th className="py-3 px-4 w-24">صفحات</th>
                    <th className="py-3 px-4 w-32">امانت / کل نسخه</th>
                    <th className="py-3 px-4 w-24 text-left">اقدام</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredPamphlets.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">{p.code}</td>
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">{p.title}</td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{p.instructorOrAuthor}</td>
                      <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{p.category}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-300">{p.pageCount}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-blue-700 dark:text-blue-400 font-semibold">
                        {p.borrowedCount} / {p.totalCopies}
                      </td>
                      <td className="py-3 px-4 text-left whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditPamphletModal(p)}
                            title="ویرایش مشخصات جزوه"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 cursor-pointer"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeletePamphlet(p.id)}
                            title="حذف جزوه"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Add Book Modal */}
      {showAddBookModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4 z-50">
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 w-full max-w-lg p-5 pb-safe max-h-[90vh] overflow-y-auto">
            <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                {editingBookId ? 'ویرایش مشخصات کتاب' : 'ثبت کتاب جدید'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddBookModal(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateBook} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-medium">کد کتاب</label>
                  <input
                    type="text"
                    required
                    placeholder="BK-600"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-medium">محل قفسه</label>
                  <input
                    type="text"
                    value={shelfLocation}
                    onChange={(e) => setShelfLocation(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-medium">عنوان کتاب</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-medium">نویسنده</label>
                  <input
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-medium">ناشر</label>
                  <input
                    type="text"
                    value={publisher}
                    onChange={(e) => setPublisher(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className={editingBookId ? '' : 'col-span-1'}>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-medium">موضوع</label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-medium">تعداد کل نسخ</label>
                  <input
                    type="number"
                    min="1"
                    value={totalCopies}
                    onChange={(e) => setTotalCopies(Number(e.target.value))}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono text-xs"
                  />
                </div>
                {editingBookId && (
                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 mb-1 font-medium">موجود در قفسه</label>
                    <input
                      type="number"
                      min="0"
                      max={totalCopies}
                      value={availableCopies}
                      onChange={(e) => setAvailableCopies(Number(e.target.value))}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono text-xs"
                    />
                  </div>
                )}
              </div>

              {bookFields.length > 0 && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-3">
                  {bookFields.map((f) => (
                    <div key={f.id}>
                      <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">{f.label}</label>
                      <input
                        type={f.type === 'number' ? 'number' : 'text'}
                        required={f.isRequired}
                        placeholder={f.defaultValue || f.label}
                        value={customValues[f.key] || ''}
                        onChange={(e) => setCustomValues((prev) => ({ ...prev, [f.key]: e.target.value }))}
                        className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs"
                      />
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddBookModal(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium cursor-pointer"
                >
                  ذخیره کتاب
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Pamphlet Modal */}
      {showAddPamphletModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4 z-50">
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 w-full max-w-md p-5 pb-safe">
            <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                {editingPamphletId ? 'ویرایش مشخصات جزوه' : 'ثبت جزوه جدید'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddPamphletModal(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreatePamphlet} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-medium">کد جزوه</label>
                <input
                  type="text"
                  required
                  placeholder="PAM-700"
                  value={pamCode}
                  onChange={(e) => setPamCode(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-medium">عنوان جزوه</label>
                <input
                  type="text"
                  required
                  value={pamTitle}
                  onChange={(e) => setPamTitle(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-medium">استاد / مدرس</label>
                  <input
                    type="text"
                    value={pamInstructor}
                    onChange={(e) => setPamInstructor(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-medium">دسته‌بندی</label>
                  <input
                    type="text"
                    value={pamCategory}
                    onChange={(e) => setPamCategory(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-medium">تعداد صفحات</label>
                  <input
                    type="number"
                    min="1"
                    value={pamPages}
                    onChange={(e) => setPamPages(Number(e.target.value))}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-medium">تعداد نسخه</label>
                  <input
                    type="number"
                    min="1"
                    value={pamCopies}
                    onChange={(e) => setPamCopies(Number(e.target.value))}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono text-xs"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddPamphletModal(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium cursor-pointer"
                >
                  ذخیره جزوه
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
