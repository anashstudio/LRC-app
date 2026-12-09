import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import { 
  PamphletRecord, 
  ChangeEventItem, 
  AnalysisSummary, 
  BookItem, 
  PersonnelProfile, 
  PamphletMasterItem, 
  CustomFieldDefinition 
} from '../types';

// Sample default data to immediately test the system
export const SAMPLE_BASELINE_DATA: PamphletRecord[] = [
  { id: '1', rowNumber: 1, fullName: 'علیرضا محمدی', personnelId: '1042', pamphletTitle: 'جزوه ریاضی عمومی ۱ - کد ۱۰۵', borrowDate: '1403/06/10' },
  { id: '2', rowNumber: 2, fullName: 'زهرا کاظمی', personnelId: '1088', pamphletTitle: 'جزوه فیزیک مغناطیس - کد ۲۱۴', borrowDate: '1403/06/15' },
  { id: '3', rowNumber: 3, fullName: 'حسین رضایی', personnelId: '1105', pamphletTitle: 'جزوه مبانی مدیریت - کد ۳۰۱', borrowDate: '1403/06/18' },
  { id: '4', rowNumber: 4, fullName: 'مریم حسینی', personnelId: '1140', pamphletTitle: '', borrowDate: '' },
  { id: '5', rowNumber: 5, fullName: 'امیرعلی کریمی', personnelId: '1202', pamphletTitle: 'جزوه شیمی آلی - کد ۴۰۲', borrowDate: '1403/06/20' },
  { id: '6', rowNumber: 6, fullName: 'سارا امینی', personnelId: '1235', pamphletTitle: '', borrowDate: '' },
  { id: '7', rowNumber: 7, fullName: 'مهدی نظری', personnelId: '1310', pamphletTitle: 'جزوه برنامه‌نویسی پایتون - کد ۵۰۱', borrowDate: '1403/06/22' },
  { id: '8', rowNumber: 8, fullName: 'فاطمه احمدی', personnelId: '1344', pamphletTitle: '', borrowDate: '' },
];

// Sample updated data simulating additions and returns
export const SAMPLE_CURRENT_DATA: PamphletRecord[] = [
  { id: '1', rowNumber: 1, fullName: 'علیرضا محمدی', personnelId: '1042', pamphletTitle: '', borrowDate: '' }, // عودت داد (حذف شد)
  { id: '2', rowNumber: 2, fullName: 'زهرا کاظمی', personnelId: '1088', pamphletTitle: 'جزوه فیزیک مغناطیس - کد ۲۱۴', borrowDate: '1403/06/15' }, // همچنان امانت
  { id: '3', rowNumber: 3, fullName: 'حسین رضایی', personnelId: '1105', pamphletTitle: '', borrowDate: '' }, // عودت داد (حذف شد)
  { id: '4', rowNumber: 4, fullName: 'مریم حسینی', personnelId: '1140', pamphletTitle: 'جزوه آمار و احتمالات مهندسی - کد ۳۰۸', borrowDate: '1403/06/28' }, // امانت جدید!
  { id: '5', rowNumber: 5, fullName: 'امیرعلی کریمی', personnelId: '1202', pamphletTitle: 'جزوه شیمی آلی - کد ۴۰۲', borrowDate: '1403/06/20' }, // همچنان امانت
  { id: '6', rowNumber: 6, fullName: 'سارا امینی', personnelId: '1235', pamphletTitle: 'جزوه زبان تخصصی - کد ۱۲۰', borrowDate: '1403/06/29' }, // امانت جدید!
  { id: '7', rowNumber: 7, fullName: 'مهدی نظری', personnelId: '1310', pamphletTitle: 'جزوه برنامه‌نویسی پایتون - کد ۵۰۱', borrowDate: '1403/06/22' }, // همچنان امانت
  { id: '8', rowNumber: 8, fullName: 'فاطمه احمدی', personnelId: '1344', pamphletTitle: 'جزوه طراحی سیستم‌ها - کد ۶۰۵', borrowDate: '1403/06/30' }, // امانت جدید!
];

/**
 * Normalizes Persian and Arabic text for column matching
 */
function normalizeHeader(str: string): string {
  if (!str) return '';
  return String(str)
    .trim()
    .replace(/[ي]/g, 'ی')
    .replace(/[ك]/g, 'ک')
    .replace(/[\u200C]/g, '') // remove zero-width non-joiner for comparison
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

/**
 * Reads Excel file (ArrayBuffer) and converts to PamphletRecord[]
 */
export function parseExcelFile(buffer: ArrayBuffer): PamphletRecord[] {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const rawData: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

  if (!rawData || rawData.length === 0) {
    return [];
  }

  // Find header row (usually row 0 or 1)
  let headerIndex = -1;
  let nameCol = -1;
  let idCol = -1;
  let pamphletCol = -1;
  let dateCol = -1;

  for (let i = 0; i < Math.min(rawData.length, 5); i++) {
    const row = rawData[i];
    if (!Array.isArray(row)) continue;

    for (let j = 0; j < row.length; j++) {
      const val = normalizeHeader(row[j]);
      if (val.includes('نام') || val.includes('پرسنل') && !val.includes('شماره') && !val.includes('کد') || val === 'name') {
        nameCol = j;
      }
      if (val.includes('شماره پرسنلی') || val.includes('کد پرسنلی') || val.includes('پرسنلی') || val === 'id' || val === 'code') {
        idCol = j;
      }
      if (val.includes('جزوه') || val.includes('عنوان') || val.includes('کتاب') || val === 'title') {
        pamphletCol = j;
      }
      if (val.includes('تاریخ') || val === 'date') {
        dateCol = j;
      }
    }

    if (nameCol !== -1 || idCol !== -1) {
      headerIndex = i;
      break;
    }
  }

  // Fallback default column order if headers not explicitly identified
  if (nameCol === -1) nameCol = 0;
  if (idCol === -1) idCol = 1;
  if (pamphletCol === -1) pamphletCol = 2;
  if (dateCol === -1) dateCol = 3;

  const records: PamphletRecord[] = [];
  const startRow = headerIndex === -1 ? 0 : headerIndex + 1;

  for (let i = startRow; i < rawData.length; i++) {
    const row = rawData[i];
    if (!row || row.every((c: any) => !c || String(c).trim() === '')) continue;

    const fullName = String(row[nameCol] || '').trim();
    const personnelId = String(row[idCol] || '').trim();
    const pamphletTitle = String(row[pamphletCol] || '').trim();
    const borrowDate = String(row[dateCol] || '').trim();

    // Skip empty dummy rows
    if (!fullName && !personnelId) continue;

    records.push({
      id: personnelId || `row-${i}`,
      rowNumber: records.length + 1,
      fullName: fullName || 'بی‌نام',
      personnelId: personnelId || String(i),
      pamphletTitle,
      borrowDate: pamphletTitle ? (borrowDate || 'ثبت نشده') : '',
    });
  }

  return records;
}

/**
 * Compare two sets of records (baseline vs current)
 * Detects:
 * 1. New Borrows (امانت جدید: در فایل قبل خالی بوده و الان پر شده)
 * 2. Returns (عودت داده شده: در فایل قبل جزوه بوده و در فایل جدید پاک شده است)
 * 3. Modifications (تغییر عنوان جزوه یا تاریخ)
 */
export function compareExcelSnapshots(
  baseline: PamphletRecord[],
  current: PamphletRecord[]
): {
  changes: ChangeEventItem[];
  summary: AnalysisSummary;
} {
  const changes: ChangeEventItem[] = [];
  const baselineMap = new Map<string, PamphletRecord>();

  // Map by personnelId or fallback to fullName
  baseline.forEach(rec => {
    const key = (rec.personnelId && rec.personnelId.trim()) || rec.fullName.trim();
    if (key) baselineMap.set(key, rec);
  });

  const currentMap = new Map<string, PamphletRecord>();
  current.forEach(rec => {
    const key = (rec.personnelId && rec.personnelId.trim()) || rec.fullName.trim();
    if (key) currentMap.set(key, rec);
  });

  let newBorrowsCount = 0;
  let newReturnsCount = 0;
  let modifiedCount = 0;
  let currentActiveLoans = 0;

  // Check each current item against baseline
  current.forEach(cur => {
    const key = (cur.personnelId && cur.personnelId.trim()) || cur.fullName.trim();
    const base = baselineMap.get(key);

    const hasActiveLoanNow = Boolean(cur.pamphletTitle && cur.pamphletTitle.trim());
    if (hasActiveLoanNow) {
      currentActiveLoans++;
    }

    if (!base) {
      // New person added to sheet
      if (hasActiveLoanNow) {
        newBorrowsCount++;
        changes.push({
          id: `ch-new-${cur.personnelId}-${Date.now()}-${Math.random()}`,
          type: 'NEW_BORROW',
          personnelId: cur.personnelId,
          fullName: cur.fullName,
          pamphletTitle: cur.pamphletTitle,
          borrowDate: cur.borrowDate || 'ثبت نشده',
          description: `پرسنل جدید اضافه شد و جزوه دریافت کرد: "${cur.pamphletTitle}"`,
          timestamp: new Date().toLocaleTimeString('fa-IR'),
          newValue: cur.pamphletTitle,
        });
      }
      return;
    }

    const hadLoanBefore = Boolean(base.pamphletTitle && base.pamphletTitle.trim());

    if (!hadLoanBefore && hasActiveLoanNow) {
      // Case 1: Was empty before, now has a pamphlet -> NEW LOAN!
      newBorrowsCount++;
      changes.push({
        id: `ch-add-${cur.personnelId}-${Date.now()}-${Math.random()}`,
        type: 'NEW_BORROW',
        personnelId: cur.personnelId,
        fullName: cur.fullName,
        pamphletTitle: cur.pamphletTitle,
        borrowDate: cur.borrowDate || 'ثبت نشده',
        description: `امانت جدید ثبت شد: "${cur.pamphletTitle}" در تاریخ ${cur.borrowDate || 'نامشخص'}`,
        timestamp: new Date().toLocaleTimeString('fa-IR'),
        newValue: cur.pamphletTitle,
      });
    } else if (hadLoanBefore && !hasActiveLoanNow) {
      // Case 2: Had pamphlet before, now deleted/empty -> RETURNED!
      newReturnsCount++;
      changes.push({
        id: `ch-ret-${cur.personnelId}-${Date.now()}-${Math.random()}`,
        type: 'RETURNED',
        personnelId: cur.personnelId,
        fullName: cur.fullName,
        pamphletTitle: base.pamphletTitle,
        borrowDate: base.borrowDate,
        description: `جزوه "${base.pamphletTitle}" عودت داده شد (شماره جزوه از اکسل پاک شد)`,
        timestamp: new Date().toLocaleTimeString('fa-IR'),
        oldValue: base.pamphletTitle,
      });
    } else if (hadLoanBefore && hasActiveLoanNow && base.pamphletTitle.trim() !== cur.pamphletTitle.trim()) {
      // Case 3: Title changed / replaced
      modifiedCount++;
      changes.push({
        id: `ch-mod-${cur.personnelId}-${Date.now()}-${Math.random()}`,
        type: 'MODIFIED',
        personnelId: cur.personnelId,
        fullName: cur.fullName,
        pamphletTitle: cur.pamphletTitle,
        borrowDate: cur.borrowDate,
        description: `عنوان جزوه تغییر کرد: از "${base.pamphletTitle}" به "${cur.pamphletTitle}"`,
        timestamp: new Date().toLocaleTimeString('fa-IR'),
        oldValue: base.pamphletTitle,
        newValue: cur.pamphletTitle,
      });
    }
  });

  // Also check if any personnel from baseline was completely removed from the sheet
  baseline.forEach(base => {
    const key = (base.personnelId && base.personnelId.trim()) || base.fullName.trim();
    if (!currentMap.has(key) && base.pamphletTitle) {
      newReturnsCount++;
      changes.push({
        id: `ch-del-row-${base.personnelId}-${Date.now()}-${Math.random()}`,
        type: 'RETURNED',
        personnelId: base.personnelId,
        fullName: base.fullName,
        pamphletTitle: base.pamphletTitle,
        borrowDate: base.borrowDate,
        description: `ردیف پرسنل با جزوه "${base.pamphletTitle}" از فایل جدید حذف یا عودت شد`,
        timestamp: new Date().toLocaleTimeString('fa-IR'),
        oldValue: base.pamphletTitle,
      });
    }
  });

  // Calculate statistics
  // Baseline active loans
  const baselineActive = baseline.filter(b => b.pamphletTitle && b.pamphletTitle.trim()).length;
  // Total historical = (baseline active loans that existed + new borrows) OR (current active + all returns tracked)
  const totalHistorical = Math.max(baselineActive + newBorrowsCount, currentActiveLoans + newReturnsCount);

  const summary: AnalysisSummary = {
    totalPersonnel: current.length,
    currentActiveLoans,
    totalReturnedLoans: newReturnsCount,
    totalHistoricalLoans: totalHistorical,
    newBorrowsCount,
    newReturnsCount,
    modifiedCount,
  };

  return { changes, summary };
}

/**
 * Exports records to an Excel (.xlsx) file and triggers browser download
 */
export function exportToExcel(records: PamphletRecord[], filename: string = 'Amanat_Jozavat.xlsx') {
  const data = [
    ['نام و نام خانوادگی', 'شماره پرسنلی', 'عنوان / شماره جزوه امانت برده شده', 'تاریخ امانت'],
    ...records.map(r => [
      r.fullName,
      r.personnelId,
      r.pamphletTitle || '',
      r.borrowDate || ''
    ])
  ];

  const worksheet = XLSX.utils.aoa_to_sheet(data);

  // Set RTL flag on sheet for Persian viewing in Excel
  if (!worksheet['!views']) worksheet['!views'] = [];
  worksheet['!views'].push({ rightToLeft: true });

  // Column widths
  worksheet['!cols'] = [
    { wch: 24 }, // Name
    { wch: 16 }, // ID
    { wch: 38 }, // Pamphlet
    { wch: 16 }  // Date
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'امانت جزوات');

  XLSX.writeFile(workbook, filename);
}

/**
 * Creates an RTL worksheet with custom column widths
 */
function createRTLSheet(data: any[][], colWidths?: number[]): XLSX.WorkSheet {
  const ws = XLSX.utils.aoa_to_sheet(data);
  if (!ws['!views']) ws['!views'] = [];
  ws['!views'].push({ rightToLeft: true });
  if (colWidths) {
    ws['!cols'] = colWidths.map(w => ({ wch: w }));
  }
  return ws;
}

/* =========================================================================
   1. قالب خام اکسل کاتالوگ کتاب‌ها (Books Template)
   ========================================================================= */

export function generateBlankBookWorkbook(customFields: CustomFieldDefinition[] = []): XLSX.WorkBook {
  const bookFields = customFields.filter(f => f.targetEntity === 'BOOK');

  const headers = [
    'کد کتاب *',
    'عنوان کتاب *',
    'نویسنده',
    'ناشر',
    'موضوع / دسته‌بندی',
    'تعداد کل موجودی',
    'محل قفسه',
    ...bookFields.map(f => `${f.label}${f.isRequired ? ' *' : ''}`)
  ];

  const sampleRow1 = [
    'BK-101',
    'طراحی الگوهای شی‌گرا (Design Patterns)',
    'اریش گاما و رالف جانسون',
    'انتشارات دانشگاهی',
    'فناوری اطلاعات و مهندسی',
    4,
    'قفسه A-01',
    ...bookFields.map(f => f.defaultValue || '')
  ];

  const sampleRow2 = [
    'BK-102',
    'مهندسی نرم‌افزار پیشرفته',
    'راجر پرسمن',
    'انتشارات فنی و مهندسی',
    'علوم کامپیوتر',
    2,
    'قفسه B-03',
    ...bookFields.map(f => f.defaultValue || '')
  ];

  const colWidths = [18, 40, 26, 24, 26, 18, 18, ...bookFields.map(() => 20)];
  const ws = createRTLSheet([headers, sampleRow1, sampleRow2], colWidths);

  // Guide sheet
  const guideWs = createRTLSheet([
    ['راهنمای تکمیل قالب ورود کتاب‌ها:'],
    ['۱. ستون‌های دارای علامت ستاره (*) مانند کد کتاب و عنوان کتاب الزامی هستند.'],
    ['۲. در صورت خالی بودن تعداد موجودی، عدد ۱ به عنوان پیش‌فرض در نظر گرفته می‌شود.'],
    ['۳. اگر پارامترهای پویای دیگری در سامانه تعریف کرده‌اید، به انتهای ستون‌ها اضافه خواهند شد.'],
    ['۴. می‌توانید سطرهای نمونه (ردیف‌های ۲ و ۳) را با سطرهای خود جایگزین نمایید.']
  ], [65]);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'کاتالوگ کتاب‌ها');
  XLSX.utils.book_append_sheet(wb, guideWs, 'راهنما');
  return wb;
}

export function downloadBlankBookTemplate(customFields: CustomFieldDefinition[] = []) {
  const wb = generateBlankBookWorkbook(customFields);
  XLSX.writeFile(wb, 'قالب_خام_ورود_کتابها.xlsx');
}

/* =========================================================================
   2. قالب خام اکسل بانک پرسنل (Personnel Template)
   ========================================================================= */

export function generateBlankPersonnelWorkbook(customFields: CustomFieldDefinition[] = []): XLSX.WorkBook {
  const persFields = customFields.filter(f => f.targetEntity === 'PERSONNEL');

  const headers = [
    'شماره پرسنلی *',
    'نام و نام خانوادگی *',
    'واحد سازمانی',
    'تلفن همراه',
    'ایمیل سازمانی',
    'وضعیت (active / inactive)',
    ...persFields.map(f => `${f.label}${f.isRequired ? ' *' : ''}`)
  ];

  const sampleRow1 = [
    '1042',
    'علیرضا محمدی',
    'فناوری اطلاعات و نرم‌افزار',
    '09121234567',
    'a.mohammadi@company.ir',
    'active',
    ...persFields.map(f => f.defaultValue || '')
  ];

  const sampleRow2 = [
    '1088',
    'زهرا کاظمی',
    'تحقیق و توسعه (R&D)',
    '09129876543',
    'z.kazemi@company.ir',
    'active',
    ...persFields.map(f => f.defaultValue || '')
  ];

  const colWidths = [18, 28, 28, 18, 26, 22, ...persFields.map(() => 20)];
  const ws = createRTLSheet([headers, sampleRow1, sampleRow2], colWidths);

  const guideWs = createRTLSheet([
    ['راهنمای تکمیل قالب ورود پرسنل:'],
    ['۱. شماره پرسنلی باید یکتا و معتبر باشد (مثلاً 1042 یا EMP-01).'],
    ['۲. نام و نام خانوادگی الزامی است.'],
    ['۳. وضعیت به طور پیش‌فرض active (فعال) خواهد بود.']
  ], [65]);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'بانک پرسنل');
  XLSX.utils.book_append_sheet(wb, guideWs, 'راهنما');
  return wb;
}

export function downloadBlankPersonnelTemplate(customFields: CustomFieldDefinition[] = []) {
  const wb = generateBlankPersonnelWorkbook(customFields);
  XLSX.writeFile(wb, 'قالب_خام_ورود_پرسنل.xlsx');
}

/* =========================================================================
   3. قالب خام اکسل مخزن جزوات آموزشی (Pamphlets Template)
   ========================================================================= */

export function generateBlankPamphletWorkbook(): XLSX.WorkBook {
  const headers = [
    'کد جزوه *',
    'عنوان جزوه *',
    'مدرس یا گردآورنده',
    'دسته‌بندی موضوعی',
    'تعداد صفحه',
    'تعداد کل نسخه'
  ];

  const sampleRow1 = [
    'PAM-105',
    'جزوه ریاضی عمومی ۱ - کد ۱۰۵',
    'دکتر حسینی',
    'علوم پایه و مهندسی',
    120,
    5
  ];

  const sampleRow2 = [
    'PAM-214',
    'جزوه فیزیک مغناطیس - کد ۲۱۴',
    'دکتر میرزایی',
    'علوم پایه',
    95,
    4
  ];

  const colWidths = [16, 38, 24, 24, 16, 16];
  const ws = createRTLSheet([headers, sampleRow1, sampleRow2], colWidths);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'مخزن جزوات');
  return wb;
}

export function downloadBlankPamphletTemplate() {
  const wb = generateBlankPamphletWorkbook();
  XLSX.writeFile(wb, 'قالب_خام_ورود_جزوات_آموزشی.xlsx');
}

/* =========================================================================
   4. قالب خام اکسل ثبت امانات کتاب (Book Loans Template)
   ========================================================================= */

export function generateBlankLoanWorkbook(): XLSX.WorkBook {
  const headers = [
    'کد کتاب *',
    'شماره پرسنلی امانت‌گیرنده *',
    'تاریخ امانت (مثال: 1403/07/01) *',
    'تاریخ مهلت عودت (مثال: 1403/07/30) *'
  ];

  const sampleRow1 = [
    'BK-101',
    '1042',
    '1403/07/01',
    '1403/07/30'
  ];

  const colWidths = [18, 28, 28, 28];
  const ws = createRTLSheet([headers, sampleRow1], colWidths);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'امانات کتاب');
  return wb;
}

export function downloadBlankLoanTemplate() {
  const wb = generateBlankLoanWorkbook();
  XLSX.writeFile(wb, 'قالب_خام_ثبت_امانات_کتاب.xlsx');
}

/* =========================================================================
   5. قالب خام اکسل مقایسه و پایش جزوات (Diff Analyzer Template)
   ========================================================================= */

export function generateBlankPamphletDiffWorkbook(): XLSX.WorkBook {
  const headers = [
    'ردیف',
    'نام و نام خانوادگی',
    'شماره پرسنلی',
    'عنوان / شماره جزوه امانت برده شده',
    'تاریخ امانت'
  ];

  const sampleRow1 = [1, 'علیرضا محمدی', '1042', 'جزوه ریاضی عمومی ۱ - کد ۱۰۵', '1403/06/10'];
  const sampleRow2 = [2, 'زهرا کاظمی', '1088', 'جزوه فیزیک مغناطیس - کد ۲۱۴', '1403/06/15'];
  const sampleRow3 = [3, 'مریم حسینی', '1140', '', ''];

  const colWidths = [10, 26, 18, 38, 18];
  const ws = createRTLSheet([headers, sampleRow1, sampleRow2, sampleRow3], colWidths);

  const guideWs = createRTLSheet([
    ['راهنمای الگوریتم مقایسه اکسل جزوات:'],
    ['۱. اگر سطری دارای شماره جزوه باشد، جزوه در دست امانت فعال آن پرسنل در نظر گرفته می‌شود.'],
    ['۲. اگر در فایل ماه بعد، شماره جزوه از جلوی نام پاک شود، به صورت خودکار به عنوان «عودت داده شده» ثبت می‌شود.'],
    ['۳. اگر شماره جزوه جدیدی اضافه شود، به عنوان «امانت جدید» شناسایی می‌شود.'],
    ['۴. آمار تجمیعی کل امانات تا کنون در پایگاه داده ذخیره و به روز می‌شود.']
  ], [75]);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'فهرست امانت جزوات');
  XLSX.utils.book_append_sheet(wb, guideWs, 'راهنما و قوانین');
  return wb;
}

export function downloadBlankPamphletDiffTemplate() {
  const wb = generateBlankPamphletDiffWorkbook();
  XLSX.writeFile(wb, 'قالب_خام_پایش_اکسل_جزوات.xlsx');
}

/* =========================================================================
   6. دانلود پکیج زیپ شامل تمامی قالب‌های خام اکسل
   ========================================================================= */

export async function downloadAllTemplatesZip(customFields: CustomFieldDefinition[] = []) {
  const zip = new JSZip();

  // Generate binary buffers for all templates
  const bookWb = generateBlankBookWorkbook(customFields);
  const persWb = generateBlankPersonnelWorkbook(customFields);
  const pamWb = generateBlankPamphletWorkbook();
  const loanWb = generateBlankLoanWorkbook();
  const diffWb = generateBlankPamphletDiffWorkbook();

  const bookBuf = XLSX.write(bookWb, { type: 'array', bookType: 'xlsx' });
  const persBuf = XLSX.write(persWb, { type: 'array', bookType: 'xlsx' });
  const pamBuf = XLSX.write(pamWb, { type: 'array', bookType: 'xlsx' });
  const loanBuf = XLSX.write(loanWb, { type: 'array', bookType: 'xlsx' });
  const diffBuf = XLSX.write(diffWb, { type: 'array', bookType: 'xlsx' });

  zip.file('۱_قالب_خام_ورود_کتابها.xlsx', bookBuf);
  zip.file('۲_قالب_خام_ورود_پرسنل.xlsx', persBuf);
  zip.file('۳_قالب_خام_ورود_جزوات_آموزشی.xlsx', pamBuf);
  zip.file('۴_قالب_خام_ثبت_امانات_کتاب.xlsx', loanBuf);
  zip.file('۵_قالب_خام_پایش_و_مقایسه_اکسل_جزوات.xlsx', diffBuf);

  const readme = `مجموعه قالب‌های خام اکسل استاندارد برای ورود اطلاعات به سامانه
============================================================

این بسته شامل ۵ فایل اکسل خام با طراحی استاندارد راست‌به‌چپ (RTL) و سرستون‌های معتبر فارسی است:

۱. قالب_خام_ورود_کتابها.xlsx:
   - برای وارد کردن فهرست کتاب‌های کاتالوگ با کد یکتا، مشخصات نویسنده و محل قفسه.
   
۲. قالب_خام_ورود_پرسنل.xlsx:
   - برای ورود اطلاعات کارکنان، کد پرسنلی، واحد و شماره تماس.

۳. قالب_خام_ورود_جزوات_آموزشی.xlsx:
   - برای ثبت عناوین جزوات و تعداد نسخه‌های موجود در مخزن.

۴. قالب_خام_ثبت_امانات_کتاب.xlsx:
   - برای ورود دسته‌ای امانات قبلی و مهلت‌های عودت.

۵. قالب_خام_پایش_و_مقایسه_اکسل_جزوات.xlsx:
   - فرمت استاندارد برای فایل‌های ماهانه جزوات جهت تشخیص خودکار عودت و امانت.

نکته: پس از پر کردن سطرها، فایل را ذخیره کرده و از طریق دکمه «ایمپورت از اکسل» در بخش مربوطه داخل نرم‌افزار بارگذاری فرمایید.
`;

  zip.file('راهنمای_استفاده_از_قالب‌ها.txt', readme);

  const content = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 }
  });

  const url = URL.createObjectURL(content);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'قالب‌های_خام_اکسل_سامانه_مدیریت_کتابخانه.zip';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* =========================================================================
   7. پارسرهای ایمپورت فایل اکسل (Import Parsers)
   ========================================================================= */

export function parseBooksExcelFile(
  buffer: ArrayBuffer, 
  customFields: CustomFieldDefinition[] = []
): { books: Omit<BookItem, 'id'>[]; errors: string[] } {
  const wb = XLSX.read(buffer, { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

  const errors: string[] = [];
  const books: Omit<BookItem, 'id'>[] = [];

  if (!rows || rows.length < 2) {
    errors.push('فایل اکسل بدون سطر داده است یا ساختار مناسبی ندارد.');
    return { books, errors };
  }

  // Header matching
  const headers = rows[0].map(h => normalizeHeader(String(h || '')));
  const codeIdx = headers.findIndex(h => h.includes('کد') || h.includes('code') || h.includes('شابک'));
  const titleIdx = headers.findIndex(h => h.includes('عنوان') || h.includes('title') || h.includes('نام کتاب'));
  const authorIdx = headers.findIndex(h => h.includes('نویسنده') || h.includes('author') || h.includes('مولف'));
  const pubIdx = headers.findIndex(h => h.includes('ناشر') || h.includes('publisher'));
  const catIdx = headers.findIndex(h => h.includes('موضوع') || h.includes('دسته') || h.includes('category'));
  const copiesIdx = headers.findIndex(h => h.includes('موجودی') || h.includes('نسخه') || h.includes('تعداد') || h.includes('copies'));
  const shelfIdx = headers.findIndex(h => h.includes('قفسه') || h.includes('محل') || h.includes('shelf'));

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.every(c => !c || String(c).trim() === '')) continue;

    const code = String(codeIdx !== -1 ? r[codeIdx] : r[0] || '').trim();
    const title = String(titleIdx !== -1 ? r[titleIdx] : r[1] || '').trim();

    if (!title || !code) {
      errors.push(`سطر ${i + 1}: کد کتاب یا عنوان کتاب خالی است و نادیده گرفته شد.`);
      continue;
    }

    const totalCopies = copiesIdx !== -1 && Number(r[copiesIdx]) > 0 ? Number(r[copiesIdx]) : 1;
    const author = String(authorIdx !== -1 ? r[authorIdx] : '').trim() || 'نامشخص';
    const publisher = String(pubIdx !== -1 ? r[pubIdx] : '').trim() || 'نامشخص';
    const category = String(catIdx !== -1 ? r[catIdx] : '').trim() || 'عمومی و متفرقه';
    const shelfLocation = String(shelfIdx !== -1 ? r[shelfIdx] : '').trim() || 'قفسه عمومی';

    // Parse custom fields if any match
    const customValues: Record<string, any> = {};
    customFields.filter(f => f.targetEntity === 'BOOK').forEach(cf => {
      const idx = headers.findIndex(h => normalizeHeader(h).includes(normalizeHeader(cf.label)));
      if (idx !== -1 && r[idx] !== undefined) {
        customValues[cf.key] = String(r[idx]).trim();
      }
    });

    books.push({
      code,
      title,
      author,
      publisher,
      category,
      totalCopies,
      availableCopies: totalCopies,
      shelfLocation,
      customValues
    });
  }

  return { books, errors };
}

export function parsePersonnelExcelFile(
  buffer: ArrayBuffer
): { personnel: Omit<PersonnelProfile, 'id' | 'currentBookLoansCount'>[]; errors: string[] } {
  const wb = XLSX.read(buffer, { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

  const errors: string[] = [];
  const personnel: Omit<PersonnelProfile, 'id' | 'currentBookLoansCount'>[] = [];

  if (!rows || rows.length < 2) {
    errors.push('فایل اکسل بدون سطر داده است.');
    return { personnel, errors };
  }

  const headers = rows[0].map(h => normalizeHeader(String(h || '')));
  const idIdx = headers.findIndex(h => h.includes('پرسنلی') || h.includes('کد') || h.includes('شماره') || h === 'id');
  const nameIdx = headers.findIndex(h => h.includes('نام') || h.includes('name'));
  const deptIdx = headers.findIndex(h => h.includes('واحد') || h.includes('دپارتمان') || h.includes('بخش') || h.includes('department'));
  const phoneIdx = headers.findIndex(h => h.includes('تلفن') || h.includes('همراه') || h.includes('تماس') || h.includes('phone') || h.includes('mobile'));
  const emailIdx = headers.findIndex(h => h.includes('ایمیل') || h.includes('email'));

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.every(c => !c || String(c).trim() === '')) continue;

    const personnelId = String(idIdx !== -1 ? r[idIdx] : r[0] || '').trim();
    const fullName = String(nameIdx !== -1 ? r[nameIdx] : r[1] || '').trim();

    if (!fullName || !personnelId) {
      errors.push(`سطر ${i + 1}: شماره پرسنلی یا نام خالی است و نادیده گرفته شد.`);
      continue;
    }

    personnel.push({
      personnelId,
      fullName,
      department: String(deptIdx !== -1 ? r[deptIdx] : '').trim() || 'عمومی',
      phone: String(phoneIdx !== -1 ? r[phoneIdx] : '').trim() || '—',
      email: String(emailIdx !== -1 ? r[emailIdx] : '').trim() || '',
      status: 'active',
      currentPamphletLoan: ''
    });
  }

  return { personnel, errors };
}

export function parsePamphletsExcelFile(
  buffer: ArrayBuffer
): { pamphlets: Omit<PamphletMasterItem, 'id' | 'borrowedCount'>[]; errors: string[] } {
  const wb = XLSX.read(buffer, { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

  const errors: string[] = [];
  const pamphlets: Omit<PamphletMasterItem, 'id' | 'borrowedCount'>[] = [];

  if (!rows || rows.length < 2) {
    errors.push('فایل اکسل بدون سطر داده است.');
    return { pamphlets, errors };
  }

  const headers = rows[0].map(h => normalizeHeader(String(h || '')));
  const codeIdx = headers.findIndex(h => h.includes('کد') || h.includes('شماره'));
  const titleIdx = headers.findIndex(h => h.includes('عنوان') || h.includes('نام') || h.includes('جزوه'));
  const instructorIdx = headers.findIndex(h => h.includes('مدرس') || h.includes('استاد') || h.includes('گردآورنده') || h.includes('نویسنده'));
  const catIdx = headers.findIndex(h => h.includes('دسته') || h.includes('موضوع'));
  const pagesIdx = headers.findIndex(h => h.includes('صفحه') || h.includes('pages'));
  const copiesIdx = headers.findIndex(h => h.includes('نسخه') || h.includes('موجودی') || h.includes('تعداد'));

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.every(c => !c || String(c).trim() === '')) continue;

    const code = String(codeIdx !== -1 ? r[codeIdx] : r[0] || '').trim();
    const title = String(titleIdx !== -1 ? r[titleIdx] : r[1] || '').trim();

    if (!code || !title) {
      continue;
    }

    pamphlets.push({
      code,
      title,
      instructorOrAuthor: String(instructorIdx !== -1 ? r[instructorIdx] : '').trim() || 'نامشخص',
      category: String(catIdx !== -1 ? r[catIdx] : '').trim() || 'عمومی',
      pageCount: pagesIdx !== -1 && Number(r[pagesIdx]) > 0 ? Number(r[pagesIdx]) : 50,
      totalCopies: copiesIdx !== -1 && Number(r[copiesIdx]) > 0 ? Number(r[copiesIdx]) : 3
    });
  }

  return { pamphlets, errors };
}

