import React, { useState, useRef } from 'react';
import {
  Camera,
  Image as ImageIcon,
  Loader2,
  Check,
  X,
  RotateCcw,
  AlertCircle,
  Sparkles,
  ScanText,
} from 'lucide-react';
import { BookItem } from '../types';
import { runLocalBookOcr } from '../utils/bookOcrParser';

type ScanEngineMode = 'ocr' | 'ai';

interface ExtractedBookDraft {
  id: string;
  selected: boolean;
  code: string;
  title: string;
  author: string;
  publisher: string;
  category: string;
  totalCopies: number;
  shelfLocation: string;
  isbn: string;
  publishYear: string;
}

interface BookPhotoScannerModalProps {
  isOpen: boolean;
  existingBooksCount: number;
  onClose: () => void;
  onRegisterBooks: (books: Omit<BookItem, 'id'>[]) => void;
}

async function compressImageFile(
  file: File
): Promise<{ base64: string; mimeType: string; previewUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('خطا در خواندن فایل تصویر'));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new window.Image();
      img.onerror = () => reject(new Error('فرمت تصویر پشتیبانی نمی‌شود'));
      img.onload = () => {
        const maxDim = 1280;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ base64: dataUrl, mimeType: file.type || 'image/jpeg', previewUrl: dataUrl });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressedUrl = canvas.toDataURL('image/jpeg', 0.85);
        resolve({
          base64: compressedUrl,
          mimeType: 'image/jpeg',
          previewUrl: compressedUrl,
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const BookPhotoScannerModal: React.FC<BookPhotoScannerModalProps> = ({
  isOpen,
  existingBooksCount,
  onClose,
  onRegisterBooks,
}) => {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const [scanMode, setScanMode] = useState<ScanEngineMode>('ocr');
  const [step, setStep] = useState<'pick' | 'analyzing' | 'review' | 'error'>('pick');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [progressText, setProgressText] = useState<string>('در حال پردازش تصویر...');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [rawOcrText, setRawOcrText] = useState<string>('');
  const [drafts, setDrafts] = useState<ExtractedBookDraft[]>([]);

  if (!isOpen) return null;

  const resetScanner = () => {
    setStep('pick');
    setPreviewUrl(null);
    setProgressText('در حال پردازش تصویر...');
    setErrorMsg('');
    setRawOcrText('');
    setDrafts([]);
  };

  const handleClose = () => {
    resetScanner();
    onClose();
  };

  const analyzeWithOcr = async (imageUrl: string) => {
    setStep('analyzing');
    setErrorMsg('');
    setRawOcrText('');
    setProgressText('در حال آماده‌سازی اسکن آفلاین...');

    try {
      const parsed = await runLocalBookOcr(imageUrl, (status) => setProgressText(status));
      if (!parsed.rawText.trim() && !parsed.title.trim()) {
        throw new Error(
          'متن خوانایی در تصویر تشخیص داده نشد. لطفاً در نور مناسب و با زاویه مستقیم از جلد یا صفحه شناسنامه کتاب عکس بگیرید.'
        );
      }

      const baseNum = existingBooksCount + 101;
      setRawOcrText(parsed.rawText);
      setDrafts([
        {
          id: `draft-${Date.now()}-0`,
          selected: true,
          code: `BK-${baseNum}`,
          title: parsed.title,
          author: parsed.author,
          publisher: parsed.publisher,
          category: parsed.category || 'عمومی',
          totalCopies: 1,
          shelfLocation: 'قفسه عمومی',
          isbn: parsed.isbn,
          publishYear: parsed.publishYear,
        },
      ]);
      setStep('review');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'خطا در خواندن متن تصویر');
      setStep('error');
    }
  };

  const analyzeWithGemini = async (imageBase64: string, mimeType: string) => {
    setStep('analyzing');
    setErrorMsg('');
    setRawOcrText('');
    setProgressText('در حال تحلیل هوشمند تصویر با سرویس هوش مصنوعی...');

    try {
      const response = await fetch('/api/books/analyze-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64, mimeType }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'خطا در تحلیل تصویر کتاب');
      }

      const detected = Array.isArray(payload?.books) ? payload.books : [];
      if (detected.length === 0) {
        throw new Error('کتابی در تصویر شناسایی نشد. لطفاً عکس واضح‌تری بگیرید.');
      }

      const baseNum = existingBooksCount + 101;
      const mappedDrafts: ExtractedBookDraft[] = detected.map(
        (
          item: {
            title?: string;
            author?: string;
            publisher?: string;
            category?: string;
            isbn?: string;
            publishYear?: string;
          },
          idx: number
        ) => ({
          id: `draft-${Date.now()}-${idx}`,
          selected: true,
          code: `BK-${baseNum + idx}`,
          title: (item.title || '').trim(),
          author: (item.author || '').trim(),
          publisher: (item.publisher || '').trim(),
          category: (item.category || 'عمومی').trim(),
          totalCopies: 1,
          shelfLocation: 'قفسه عمومی',
          isbn: (item.isbn || '').trim(),
          publishYear: (item.publishYear || '').trim(),
        })
      );

      setDrafts(mappedDrafts);
      setStep('review');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'خطا در پردازش تصویر');
      setStep('error');
    }
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setStep('analyzing');
    setErrorMsg('');

    try {
      const { base64, mimeType, previewUrl: url } = await compressImageFile(file);
      setPreviewUrl(url);

      if (scanMode === 'ocr') {
        await analyzeWithOcr(url);
      } else {
        await analyzeWithGemini(base64, mimeType);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'خطا در پردازش تصویر');
      setStep('error');
    }
  };

  const updateDraft = (id: string, patch: Partial<ExtractedBookDraft>) => {
    setDrafts((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  };

  const selectedCount = drafts.filter((d) => d.selected && d.title.trim()).length;

  const handleConfirmSave = (e: React.FormEvent) => {
    e.preventDefault();
    const toSave: Omit<BookItem, 'id'>[] = drafts
      .filter((d) => d.selected && d.title.trim())
      .map((d) => ({
        code: d.code.trim() || `BK-${Date.now().toString().slice(-4)}`,
        title: d.title.trim(),
        author: d.author.trim() || 'نامشخص',
        publisher: d.publisher.trim() || 'نامشخص',
        category: d.category.trim() || 'عمومی',
        totalCopies: Math.max(1, Number(d.totalCopies) || 1),
        availableCopies: Math.max(1, Number(d.totalCopies) || 1),
        shelfLocation: d.shelfLocation.trim() || 'قفسه عمومی',
        customValues: {
          ...(d.isbn ? { isbn: d.isbn } : {}),
          ...(d.publishYear ? { publishYear: d.publishYear } : {}),
        },
      }));

    if (toSave.length === 0) return;
    onRegisterBooks(toSave);
    handleClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4 z-50">
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileSelected}
        className="hidden"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelected}
        className="hidden"
      />

      <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden pb-safe">
        <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mt-3 sm:hidden shrink-0" />

        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
          <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">ثبت کتاب از روی عکس</h3>
          <button
            type="button"
            onClick={handleClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
            aria-label="بستن"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {step === 'pick' && (
            <div className="space-y-4">
              {/* Scan Mode Switcher */}
              <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => setScanMode('ocr')}
                  className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    scanMode === 'ocr'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <ScanText size={15} />
                  <span>اسکن بدون کلید (آفلاین)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setScanMode('ai')}
                  className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    scanMode === 'ai'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Sparkles size={15} />
                  <span>هوش مصنوعی (کلید API)</span>
                </button>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {scanMode === 'ocr'
                  ? 'در این حالت متن روی جلد یا صفحه شناسنامه کتاب بدون نیاز به کلید API مستقیماً در گوشی یا مرورگر شما خوانده و فیلدهای کتاب پر می‌شوند.'
                  : 'در این حالت (در صورت تنظیم کلید API در تنظیمات پروژه) تصویر توسط هوش مصنوعی تحلیل شده و حتی چند کتاب در یک قفسه همزمان استخراج می‌شوند.'}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="min-h-[56px] px-4 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Camera size={18} />
                  <span>عکسبرداری با دوربین</span>
                </button>

                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="min-h-[56px] px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ImageIcon size={18} />
                  <span>انتخاب عکس از گالری</span>
                </button>
              </div>
            </div>
          )}

          {step === 'analyzing' && (
            <div className="space-y-4 py-4 text-center">
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt="پیش‌نمایش کتاب"
                  className="w-full max-h-52 object-contain rounded-xl bg-slate-100 dark:bg-slate-800 mx-auto"
                />
              )}
              <div className="flex items-center justify-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 py-2">
                <Loader2 size={18} className="animate-spin text-blue-600 shrink-0" />
                <span>{progressText}</span>
              </div>
            </div>
          )}

          {step === 'error' && (
            <div className="space-y-4">
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt="تصویر کتاب"
                  className="w-full max-h-44 object-contain rounded-xl bg-slate-100 dark:bg-slate-800 mx-auto"
                />
              )}
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2.5">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span className="leading-relaxed">{errorMsg}</span>
              </div>

              {previewUrl && scanMode === 'ai' && (
                <button
                  type="button"
                  onClick={() => {
                    setScanMode('ocr');
                    void analyzeWithOcr(previewUrl);
                  }}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-medium flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ScanText size={16} />
                  <span>خواندن همین عکس بدون کلید API (حالت آفلاین)</span>
                </button>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex-1 min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Camera size={15} />
                  <span>عکسبرداری مجدد</span>
                </button>
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ImageIcon size={15} />
                  <span>انتخاب عکس دیگر</span>
                </button>
              </div>
            </div>
          )}

          {step === 'review' && (
            <form id="scanner-review-form" onSubmit={handleConfirmSave} className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {previewUrl && (
                    <img
                      src={previewUrl}
                      alt="تصویر کتاب"
                      className="w-12 h-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                  )}
                  <div className="text-xs">
                    <div className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      {drafts.length.toLocaleString('fa-IR')} کتاب آماده ثبت
                    </div>
                    <div className="text-slate-500 dark:text-slate-400 mt-0.5">پیش از ثبت می‌توانید مشخصات را بررسی یا اصلاح کنید</div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={resetScanner}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <RotateCcw size={13} />
                  <span>عکس جدید</span>
                </button>
              </div>

              {rawOcrText && (
                <details className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3 text-xs">
                  <summary className="font-medium text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                    مشاهده متن خام خوانده‌شده از تصویر
                  </summary>
                  <pre className="mt-2 whitespace-pre-wrap text-[11px] leading-relaxed text-slate-600 dark:text-slate-400 font-sans select-all">
                    {rawOcrText}
                  </pre>
                </details>
              )}

              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {drafts.map((book, idx) => (
                  <div key={book.id} className="p-4 space-y-3 bg-white dark:bg-slate-900">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={book.selected}
                        onChange={(e) => updateDraft(book.id, { selected: e.target.checked })}
                        className="rounded w-4 h-4 text-blue-600"
                      />
                      <span>کتاب {(idx + 1).toLocaleString('fa-IR')}</span>
                    </label>

                    <div className={`space-y-2.5 text-xs ${!book.selected ? 'opacity-50' : ''}`}>
                      <div>
                        <label className="block text-slate-600 dark:text-slate-400 mb-1">عنوان کتاب</label>
                        <input
                          type="text"
                          required={book.selected}
                          value={book.title}
                          onChange={(e) => updateDraft(book.id, { title: e.target.value })}
                          className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-medium"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-slate-600 dark:text-slate-400 mb-1">نویسنده / مترجم</label>
                          <input
                            type="text"
                            value={book.author}
                            onChange={(e) => updateDraft(book.id, { author: e.target.value })}
                            className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-600 dark:text-slate-400 mb-1">ناشر</label>
                          <input
                            type="text"
                            value={book.publisher}
                            onChange={(e) => updateDraft(book.id, { publisher: e.target.value })}
                            className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div>
                          <label className="block text-slate-600 dark:text-slate-400 mb-1">کد کتاب</label>
                          <input
                            type="text"
                            value={book.code}
                            onChange={(e) => updateDraft(book.id, { code: e.target.value })}
                            className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-600 dark:text-slate-400 mb-1">موضوع</label>
                          <input
                            type="text"
                            value={book.category}
                            onChange={(e) => updateDraft(book.id, { category: e.target.value })}
                            className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-600 dark:text-slate-400 mb-1">تعداد نسخه</label>
                          <input
                            type="number"
                            min="1"
                            value={book.totalCopies}
                            onChange={(e) => updateDraft(book.id, { totalCopies: Number(e.target.value) })}
                            className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-600 dark:text-slate-400 mb-1">محل قفسه</label>
                          <input
                            type="text"
                            value={book.shelfLocation}
                            onChange={(e) => updateDraft(book.id, { shelfLocation: e.target.value })}
                            className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-slate-600 dark:text-slate-400 mb-1">شابک (ISBN)</label>
                          <input
                            type="text"
                            value={book.isbn}
                            onChange={(e) => updateDraft(book.id, { isbn: e.target.value })}
                            placeholder="در صورت نیاز وارد کنید"
                            className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-600 dark:text-slate-400 mb-1">سال چاپ</label>
                          <input
                            type="text"
                            value={book.publishYear}
                            onChange={(e) => updateDraft(book.id, { publishYear: e.target.value })}
                            placeholder="مثلاً ۱۴۰۲"
                            className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </form>
          )}
        </div>

        {/* Footer Actions on Review */}
        {step === 'review' && (
          <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={handleClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-medium cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              form="scanner-review-form"
              disabled={selectedCount === 0}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <Check size={15} />
              <span>ثبت {selectedCount.toLocaleString('fa-IR')} کتاب در کاتالوگ</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
