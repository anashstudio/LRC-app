import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  FileSpreadsheet,
  Library,
  Users,
  ClipboardList,
  Sliders,
  Plus,
  ArrowRight,
  RotateCcw,
  Camera,
  Settings,
} from 'lucide-react';
import { DashboardOverviewView } from './components/DashboardOverviewView';
import { LibraryLoansView } from './components/LibraryLoansView';
import { PamphletsHubView } from './components/PamphletsHubView';
import { CatalogView } from './components/CatalogView';
import { PersonnelManagementView } from './components/PersonnelManagementView';
import { AuditReportsView } from './components/AuditReportsView';
import { DynamicSchemaManager } from './components/DynamicSchemaManager';
import { SettingsDeploymentView } from './components/SettingsDeploymentView';
import { BookPhotoScannerModal } from './components/BookPhotoScannerModal';
import { HostLoginScreen } from './components/HostLoginScreen';
import { HostSetupWizard } from './components/HostSetupWizard';
import {
  SAMPLE_BASELINE_DATA,
  SAMPLE_CURRENT_DATA,
  parseExcelFile,
  compareExcelSnapshots,
  exportToExcel,
} from './utils/excelHelper';
import {
  INITIAL_PERSONNEL,
  INITIAL_BOOKS,
  INITIAL_BOOK_LOANS,
  INITIAL_PAMPHLETS_MASTER,
} from './data/mockEnterpriseData';
import { INITIAL_CUSTOM_FIELDS } from './data/initialCustomFields';
import { loadStoredState, saveStoredState, clearAllStoredState } from './utils/storage';
import { DEFAULT_APP_SETTINGS, applyThemeToDocument } from './utils/themePresets';
import {
  LibraryFullSnapshot,
  HostAuthStatus,
  getSavedHostAuthToken,
  setSavedHostAuthToken,
  checkHostAuthStatus,
  completeHostInstallation,
  loginToHost,
  pullSnapshotFromHost,
  pushSnapshotToHost,
  isCapacitorNative,
  fetchHostPublicConfig,
} from './utils/hostSync';
import {
  AppModuleTab,
  AppSettings,
  HostDatabaseConfig,
  PamphletRecord,
  PersonnelProfile,
  BookItem,
  BookLoanRecord,
  PamphletMasterItem,
  CustomFieldDefinition,
} from './types';

const STORAGE_KEYS = {
  personnel: 'lib_app_personnel_v2',
  books: 'lib_app_books_v2',
  bookLoans: 'lib_app_book_loans_v2',
  pamphlets: 'lib_app_pamphlets_v2',
  customFields: 'lib_app_custom_fields_v2',
  baselineRecords: 'lib_app_baseline_records_v2',
  currentRecords: 'lib_app_current_records_v2',
  settings: 'lib_app_settings_v2',
};

const TAB_TITLES: Record<AppModuleTab, string> = {
  dashboard: 'داشبورد',
  loans: 'امانت کتاب',
  pamphlets_diff: 'پایش جزوات و اکسل',
  catalog: 'کاتالوگ کتاب و جزوه',
  personnel: 'پرسنل و اعضا',
  reports: 'گزارش سوابق',
  schema: 'ستون‌های سفارشی',
  settings: 'تنظیمات و بسته توسعه',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<AppModuleTab>('dashboard');
  const [showQuickLoanModal, setShowQuickLoanModal] = useState(false);
  const [showScannerModal, setShowScannerModal] = useState(false);

  const [settings, setSettings] = useState<AppSettings>(() => {
    const stored = loadStoredState<Partial<AppSettings>>(STORAGE_KEYS.settings, DEFAULT_APP_SETTINGS);
    return {
      ...DEFAULT_APP_SETTINGS,
      ...stored,
      hostApiUrl: stored.hostApiUrl?.trim() ? stored.hostApiUrl : DEFAULT_APP_SETTINGS.hostApiUrl,
      githubRepoUrl: stored.githubRepoUrl?.trim() ? stored.githubRepoUrl : DEFAULT_APP_SETTINGS.githubRepoUrl,
    };
  });

  const [personnel, setPersonnel] = useState<PersonnelProfile[]>(() =>
    loadStoredState(STORAGE_KEYS.personnel, INITIAL_PERSONNEL)
  );
  const [books, setBooks] = useState<BookItem[]>(() =>
    loadStoredState(STORAGE_KEYS.books, INITIAL_BOOKS)
  );
  const [bookLoans, setBookLoans] = useState<BookLoanRecord[]>(() =>
    loadStoredState(STORAGE_KEYS.bookLoans, INITIAL_BOOK_LOANS)
  );
  const [pamphlets, setPamphlets] = useState<PamphletMasterItem[]>(() =>
    loadStoredState(STORAGE_KEYS.pamphlets, INITIAL_PAMPHLETS_MASTER)
  );
  const [customFields, setCustomFields] = useState<CustomFieldDefinition[]>(() =>
    loadStoredState(STORAGE_KEYS.customFields, INITIAL_CUSTOM_FIELDS)
  );
  const [baselineRecords, setBaselineRecords] = useState<PamphletRecord[]>(() =>
    loadStoredState(STORAGE_KEYS.baselineRecords, SAMPLE_BASELINE_DATA)
  );
  const [currentRecords, setCurrentRecords] = useState<PamphletRecord[]>(() =>
    loadStoredState(STORAGE_KEYS.currentRecords, SAMPLE_CURRENT_DATA)
  );

  const [hostAuthToken, setHostAuthToken] = useState<string>(() => getSavedHostAuthToken());
  const [hostStatus, setHostStatus] = useState<HostAuthStatus | null>(null);
  const [hostSyncStatusLabel, setHostSyncStatusLabel] = useState<string>('');
  const skipNextAutoPushRef = useRef<boolean>(false);
  const hasPulledInitialHostRef = useRef<boolean>(false);
  const latestHostApiUrlRef = useRef<string>(settings.hostApiUrl);
  const latestHostUpdateKeyRef = useRef<string>(settings.hostUpdateKey);
  latestHostApiUrlRef.current = settings.hostApiUrl;
  latestHostUpdateKeyRef.current = settings.hostUpdateKey;

  const [baselineFileName, setBaselineFileName] = useState('نسخه_مبنا_جزوات.xlsx');
  const [currentFileName, setCurrentFileName] = useState('نسخه_جدید_جزوات.xlsx');

  const baselineInputRef = useRef<HTMLInputElement>(null);
  const currentInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    saveStoredState(STORAGE_KEYS.settings, settings);
    applyThemeToDocument(settings);
    document.title = settings.brandName?.trim() || 'سامانه کتابخانه';
  }, [settings]);

  useEffect(() => saveStoredState(STORAGE_KEYS.personnel, personnel), [personnel]);
  useEffect(() => saveStoredState(STORAGE_KEYS.books, books), [books]);
  useEffect(() => saveStoredState(STORAGE_KEYS.bookLoans, bookLoans), [bookLoans]);
  useEffect(() => saveStoredState(STORAGE_KEYS.pamphlets, pamphlets), [pamphlets]);
  useEffect(() => saveStoredState(STORAGE_KEYS.customFields, customFields), [customFields]);
  useEffect(() => saveStoredState(STORAGE_KEYS.baselineRecords, baselineRecords), [baselineRecords]);
  useEffect(() => saveStoredState(STORAGE_KEYS.currentRecords, currentRecords), [currentRecords]);

  const applyImportedSnapshot = useCallback((data: Partial<LibraryFullSnapshot>) => {
    skipNextAutoPushRef.current = true;
    if (Array.isArray(data.personnel)) setPersonnel(data.personnel);
    if (Array.isArray(data.books)) setBooks(data.books);
    if (Array.isArray(data.bookLoans)) setBookLoans(data.bookLoans);
    if (Array.isArray(data.pamphlets)) setPamphlets(data.pamphlets);
    if (Array.isArray(data.customFields)) setCustomFields(data.customFields);
    if (Array.isArray(data.baselineRecords)) setBaselineRecords(data.baselineRecords);
    if (Array.isArray(data.currentRecords)) setCurrentRecords(data.currentRecords);
    if (data.settings && typeof data.settings === 'object') {
      setSettings((prev) => ({ ...prev, ...data.settings }));
    }
  }, []);

  // Detect PHP host or native Capacitor app and pull live config + DB state without overwriting dev-panel edits
  useEffect(() => {
    let cancelled = false;
    const isNativeMobile = isCapacitorNative();
    let lastRefreshAt = 0;

    const refreshFromHost = async (isInitialMount: boolean) => {
      const apiUrl = latestHostApiUrlRef.current;
      const updateKey = latestHostUpdateKeyRef.current;
      const status = await checkHostAuthStatus(apiUrl, hostAuthToken);
      if (cancelled) return;
      setHostStatus(status);

      const shouldPullFromHost = status.isPhpHost || (isNativeMobile && apiUrl.trim().length > 0);

      if (shouldPullFromHost && status.installed) {
        if (!status.authRequired || status.authenticated) {
          const pulled = await pullSnapshotFromHost(apiUrl, updateKey, hostAuthToken);
          if (cancelled) return;
          if (pulled.ok && pulled.data) {
            applyImportedSnapshot(pulled.data);
            setHostSyncStatusLabel(
              isNativeMobile
                ? 'متصل به دیتابیس هاست (موبایل همگام شد)'
                : 'متصل به دیتابیس هاست (اطلاعات همگام شد)'
            );
          } else {
            const pubCfg = await fetchHostPublicConfig(apiUrl);
            if (!cancelled && pubCfg.ok && (pubCfg.settings || pubCfg.customFields)) {
              applyImportedSnapshot({
                settings: pubCfg.settings as AppSettings | undefined,
                customFields: pubCfg.customFields,
              });
            }
          }
        } else {
          const pubCfg = await fetchHostPublicConfig(apiUrl);
          if (!cancelled && pubCfg.ok && (pubCfg.settings || pubCfg.customFields)) {
            applyImportedSnapshot({
              settings: pubCfg.settings as AppSettings | undefined,
              customFields: pubCfg.customFields,
            });
          }
        }
      }

      if (isInitialMount) {
        hasPulledInitialHostRef.current = true;
      }
      lastRefreshAt = Date.now();
    };

    void refreshFromHost(true);

    const handleVisibility = () => {
      if (document.visibilityState !== 'visible') return;
      if (!isNativeMobile && typeof window !== 'undefined' && window.location.hostname.includes('ais-')) {
        return;
      }
      if (Date.now() - lastRefreshAt < 15000) return;
      void refreshFromHost(false);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [hostAuthToken, applyImportedSnapshot]);

  const fullSnapshot: LibraryFullSnapshot = useMemo(
    () => ({
      personnel,
      books,
      bookLoans,
      pamphlets,
      customFields,
      baselineRecords,
      currentRecords,
      settings,
    }),
    [
      personnel,
      books,
      bookLoans,
      pamphlets,
      customFields,
      baselineRecords,
      currentRecords,
      settings,
    ]
  );

  // Automatic bi-directional push to host database when changes occur on web or mobile
  useEffect(() => {
    const canSync =
      settings.autoSyncHost &&
      hasPulledInitialHostRef.current &&
      hostStatus?.installed !== false &&
      (hostStatus?.isPhpHost || settings.hostApiUrl.trim().length > 0) &&
      (!hostStatus?.authRequired || hostStatus?.authenticated);

    if (!canSync) return;

    if (skipNextAutoPushRef.current) {
      skipNextAutoPushRef.current = false;
      return;
    }

    const timer = window.setTimeout(async () => {
      const res = await pushSnapshotToHost(
        settings.hostApiUrl,
        settings.hostUpdateKey,
        fullSnapshot,
        hostAuthToken
      );
      if (res.ok) {
        const nowStr = new Date().toLocaleTimeString('fa-IR', {
          hour: '2-digit',
          minute: '2-digit',
        });
        setHostSyncStatusLabel(`آخرین همگام‌سازی خودکار با هاست: ${nowStr}`);
      } else if (res.authRequired) {
        setHostStatus((prev) => (prev ? { ...prev, authenticated: false } : prev));
      } else if (hostStatus?.isPhpHost) {
        setHostSyncStatusLabel(`خطا در ذخیره روی هاست: ${res.message}`);
      }
    }, 900);

    return () => window.clearTimeout(timer);
  }, [
    fullSnapshot,
    settings.autoSyncHost,
    settings.hostApiUrl,
    settings.hostUpdateKey,
    hostStatus,
    hostAuthToken,
  ]);

  const { changes, summary } = useMemo(
    () => compareExcelSnapshots(baselineRecords, currentRecords),
    [baselineRecords, currentRecords]
  );

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // --- Book Loans ---
  const handleAddBookLoan = (
    personnelId: string,
    bookId: string,
    borrowDate: string,
    dueDate: string
  ) => {
    const person = personnel.find((p) => p.personnelId === personnelId);
    const book = books.find((b) => b.id === bookId);
    if (!person || !book) return;

    if (book.availableCopies <= 0) {
      showToast('نسخه‌ای از این کتاب در قفسه موجود نیست.');
      return;
    }

    const newLoan: BookLoanRecord = {
      id: `bl-${Date.now()}`,
      bookId: book.id,
      bookTitle: book.title,
      personnelId: person.personnelId,
      personnelName: person.fullName,
      borrowDate,
      dueDate,
      status: 'ACTIVE',
    };

    setBookLoans((prev) => [newLoan, ...prev]);
    setBooks((prev) =>
      prev.map((b) =>
        b.id === bookId ? { ...b, availableCopies: Math.max(0, b.availableCopies - 1) } : b
      )
    );
    setPersonnel((prev) =>
      prev.map((p) =>
        p.personnelId === personnelId
          ? { ...p, currentBookLoansCount: p.currentBookLoansCount + 1 }
          : p
      )
    );
    showToast(`امانت کتاب «${book.title}» برای ${person.fullName} ثبت شد.`);
  };

  const handleReturnBookLoan = (loanId: string) => {
    const loan = bookLoans.find((l) => l.id === loanId);
    if (!loan || loan.status === 'RETURNED') return;

    const returnDate = '1403/07/02';
    setBookLoans((prev) =>
      prev.map((l) => (l.id === loanId ? { ...l, status: 'RETURNED', returnDate } : l))
    );
    setBooks((prev) =>
      prev.map((b) =>
        b.id === loan.bookId ? { ...b, availableCopies: b.availableCopies + 1 } : b
      )
    );
    setPersonnel((prev) =>
      prev.map((p) =>
        p.personnelId === loan.personnelId
          ? { ...p, currentBookLoansCount: Math.max(0, p.currentBookLoansCount - 1) }
          : p
      )
    );
    showToast(`عودت کتاب «${loan.bookTitle}» ثبت شد.`);
  };

  // --- Personnel ---
  const handleAddPersonnel = (
    personData: Omit<PersonnelProfile, 'id' | 'currentBookLoansCount'>
  ) => {
    const newPerson: PersonnelProfile = {
      ...personData,
      id: `p-${personData.personnelId}-${Date.now()}`,
      currentBookLoansCount: 0,
    };
    setPersonnel((prev) => [...prev, newPerson]);
    setCurrentRecords((prev) => [
      ...prev,
      {
        id: newPerson.personnelId,
        rowNumber: prev.length + 1,
        fullName: newPerson.fullName,
        personnelId: newPerson.personnelId,
        pamphletTitle: personData.currentPamphletLoan || '',
        borrowDate: '',
      },
    ]);
    showToast(`پرسنل «${newPerson.fullName}» ثبت شد.`);
  };

  const handleUpdatePersonnel = (updated: PersonnelProfile) => {
    const previous = personnel.find((p) => p.id === updated.id);
    setPersonnel((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    if (previous) {
      setBookLoans((prev) =>
        prev.map((l) =>
          l.personnelId === previous.personnelId
            ? { ...l, personnelId: updated.personnelId, personnelName: updated.fullName }
            : l
        )
      );
      setCurrentRecords((prev) =>
        prev.map((r) =>
          r.personnelId === previous.personnelId
            ? { ...r, personnelId: updated.personnelId, fullName: updated.fullName }
            : r
        )
      );
    }
    showToast(`مشخصات «${updated.fullName}» ذخیره و اعمال شد.`);
  };

  const handleDeletePersonnel = (personId: string) => {
    const target = personnel.find((p) => p.id === personId);
    setPersonnel((prev) => prev.filter((p) => p.id !== personId));
    if (target) {
      showToast(`پرسنل «${target.fullName}» حذف شد.`);
    }
  };

  const handleBulkAddPersonnel = (
    people: Omit<PersonnelProfile, 'id' | 'currentBookLoansCount'>[]
  ) => {
    const mapped: PersonnelProfile[] = people.map((p, i) => ({
      ...p,
      id: `p-${p.personnelId}-${Date.now()}-${i}`,
      currentBookLoansCount: 0,
    }));
    setPersonnel((prev) => [...prev, ...mapped]);
  };

  // --- Books & Pamphlets ---
  const handleAddBook = (bookData: Omit<BookItem, 'id'>) => {
    setBooks((prev) => [...prev, { ...bookData, id: `b-${Date.now()}` }]);
    showToast(`کتاب «${bookData.title}» به کاتالوگ اضافه شد.`);
  };

  const handleUpdateBook = (updated: BookItem) => {
    setBooks((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
    setBookLoans((prev) =>
      prev.map((l) => (l.bookId === updated.id ? { ...l, bookTitle: updated.title } : l))
    );
    showToast(`تغییرات کتاب «${updated.title}» ذخیره و اعمال شد.`);
  };

  const handleDeleteBook = (bookId: string) => {
    const target = books.find((b) => b.id === bookId);
    setBooks((prev) => prev.filter((b) => b.id !== bookId));
    if (target) {
      showToast(`کتاب «${target.title}» حذف شد.`);
    }
  };

  const handleBulkAddBooks = (items: Omit<BookItem, 'id'>[]) => {
    const mapped = items.map((b, i) => ({ ...b, id: `b-${Date.now()}-${i}` }));
    setBooks((prev) => [...prev, ...mapped]);
  };

  const handleAddPamphlet = (
    pamphletData: Omit<PamphletMasterItem, 'id' | 'borrowedCount'>
  ) => {
    setPamphlets((prev) => [
      ...prev,
      { ...pamphletData, id: `pam-${Date.now()}`, borrowedCount: 0 },
    ]);
    showToast(`جزوه «${pamphletData.title}» ثبت شد.`);
  };

  const handleUpdatePamphlet = (updated: PamphletMasterItem) => {
    setPamphlets((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    showToast(`مشخصات جزوه «${updated.title}» ذخیره و اعمال شد.`);
  };

  const handleDeletePamphlet = (pamphletId: string) => {
    const target = pamphlets.find((p) => p.id === pamphletId);
    setPamphlets((prev) => prev.filter((p) => p.id !== pamphletId));
    if (target) {
      showToast(`جزوه «${target.title}» حذف شد.`);
    }
  };

  const handleBulkAddPamphlets = (
    items: Omit<PamphletMasterItem, 'id' | 'borrowedCount'>[]
  ) => {
    const mapped = items.map((p, i) => ({
      ...p,
      id: `pam-${Date.now()}-${i}`,
      borrowedCount: 0,
    }));
    setPamphlets((prev) => [...prev, ...mapped]);
  };

  const handleSaveSettingsNow = async () => {
    saveStoredState(STORAGE_KEYS.settings, settings);
    applyThemeToDocument(settings);
    document.title = settings.brandName?.trim() || 'سامانه کتابخانه';

    if (hostStatus?.isPhpHost || (settings.autoSyncHost && settings.hostApiUrl.trim())) {
      const res = await pushSnapshotToHost(
        settings.hostApiUrl,
        settings.hostUpdateKey,
        fullSnapshot,
        hostAuthToken
      );
      if (res.ok) {
        setHostSyncStatusLabel('تمام تنظیمات و تغییرات مستقیماً روی دیتابیس هاست ذخیره شد.');
        showToast('نام، تنظیمات و اطلاعات با موفقیت روی هاست اصلی ذخیره و اعمال شد.');
        return;
      }
      setHostSyncStatusLabel(`ذخیره در مرورگر انجام شد؛ خطا در هاست: ${res.message}`);
      showToast(`در این دستگاه ذخیره شد؛ اما روی هاست اصلی اعمال نشد (${res.message})`);
      return;
    }
    showToast('نام، عنوان و تنظیمات در مرورگر ذخیره و اعمال شد.');
  };

  // --- Pamphlet Excel Diff & Live Table ---
  const handleBaselineFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const records = parseExcelFile(buffer);
      if (records.length === 0) {
        showToast('داده‌ای در فایل اکسل مبنا یافت نشد.');
        return;
      }
      setBaselineRecords(records);
      setBaselineFileName(file.name);
      showToast(`فایل مبنا با ${records.length.toLocaleString('fa-IR')} ردیف بارگذاری شد.`);
    } catch {
      showToast('خطا در خواندن فایل اکسل مبنا.');
    } finally {
      e.target.value = '';
    }
  };

  const handleCurrentFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const records = parseExcelFile(buffer);
      if (records.length === 0) {
        showToast('داده‌ای در فایل اکسل جدید یافت نشد.');
        return;
      }
      setCurrentRecords(records);
      setCurrentFileName(file.name);
      showToast('فایل جدید بارگذاری و مقایسه شد.');
    } catch {
      showToast('خطا در خواندن فایل اکسل جدید.');
    } finally {
      e.target.value = '';
    }
  };

  const handleLoadDemo = () => {
    setBaselineRecords(SAMPLE_BASELINE_DATA);
    setCurrentRecords(SAMPLE_CURRENT_DATA);
    setBaselineFileName('نسخه_مبنا_جزوات.xlsx');
    setCurrentFileName('نسخه_جدید_جزوات.xlsx');
    showToast('داده‌های نمونه بارگذاری شد.');
  };

  const handleReturnPamphlet = (personnelId: string) => {
    const target = currentRecords.find((r) => r.personnelId === personnelId);
    if (!target) return;
    setCurrentRecords((prev) =>
      prev.map((r) =>
        r.personnelId === personnelId ? { ...r, pamphletTitle: '', borrowDate: '' } : r
      )
    );
    setPersonnel((prev) =>
      prev.map((p) =>
        p.personnelId === personnelId ? { ...p, currentPamphletLoan: '' } : p
      )
    );
    showToast(`جزوه «${target.pamphletTitle}» عودت داده شد.`);
  };

  const handleBorrowPamphlet = (personnelId: string, title: string, date: string) => {
    setCurrentRecords((prev) =>
      prev.map((r) =>
        r.personnelId === personnelId ? { ...r, pamphletTitle: title, borrowDate: date } : r
      )
    );
    setPersonnel((prev) =>
      prev.map((p) =>
        p.personnelId === personnelId ? { ...p, currentPamphletLoan: title } : p
      )
    );
    showToast(`جزوه «${title}» به پرسنل ${personnelId} امانت داده شد.`);
  };

  const handleExportCurrent = () => {
    exportToExcel(currentRecords, 'امانت_جزوات_به‌روزشده.xlsx');
    showToast('فایل اکسل ذخیره شد.');
  };

  const handleResetAllData = () => {
    clearAllStoredState(Object.values(STORAGE_KEYS));
    setPersonnel(INITIAL_PERSONNEL);
    setBooks(INITIAL_BOOKS);
    setBookLoans(INITIAL_BOOK_LOANS);
    setPamphlets(INITIAL_PAMPHLETS_MASTER);
    setCustomFields(INITIAL_CUSTOM_FIELDS);
    setBaselineRecords(SAMPLE_BASELINE_DATA);
    setCurrentRecords(SAMPLE_CURRENT_DATA);
    setSettings(DEFAULT_APP_SETTINGS);
    showToast('اطلاعات سامانه به حالت اولیه بازگردانی شد.');
  };

  const handleHostLogin = async (username: string, password: string) => {
    const result = await loginToHost(settings.hostApiUrl, username, password);
    if (result.ok && result.token) {
      setSavedHostAuthToken(result.token);
      setHostAuthToken(result.token);
      setHostStatus((prev) =>
        prev ? { ...prev, authenticated: true, username: result.username } : prev
      );
      showToast(result.message);
    }
    return { ok: result.ok, message: result.message };
  };

  const handleHostLogout = () => {
    setSavedHostAuthToken('');
    setHostAuthToken('');
    setHostStatus((prev) => (prev ? { ...prev, authenticated: false } : prev));
    showToast('از حساب هاست خارج شدید.');
  };

  const handleCompleteHostInstall = async (params: {
    username: string;
    email?: string;
    password: string;
    updateKey: string;
    dbConfig: HostDatabaseConfig;
    settingsPatch: Partial<AppSettings>;
  }) => {
    const nextSettings: AppSettings = {
      ...settings,
      ...params.settingsPatch,
    };
    setSettings(nextSettings);

    const res = await completeHostInstallation(nextSettings.hostApiUrl, {
      username: params.username,
      email: params.email,
      password: params.password,
      updateKey: params.updateKey,
      dbConfig: params.dbConfig,
      settings: nextSettings,
      snapshot: { ...fullSnapshot, settings: nextSettings },
    });

    if (res.ok && res.token) {
      setSavedHostAuthToken(res.token);
      setHostAuthToken(res.token);
      setHostStatus((prev) =>
        prev
          ? {
              ...prev,
              installed: true,
              authenticated: true,
              username: res.username,
            }
          : prev
      );
      showToast(res.message);
    }
    return { ok: res.ok, message: res.message };
  };

  const openQuickLoan = () => {
    setActiveTab('loans');
    setShowQuickLoanModal(true);
  };

  // Show Web Initial Setup Wizard ONLY when running on an unconfigured fresh PHP host
  if (hostStatus?.isPhpHost && !hostStatus.installed) {
    return (
      <HostSetupWizard
        initialSettings={settings}
        checks={hostStatus?.checks}
        onCompleteInstall={handleCompleteHostInstall}
      />
    );
  }

  // Show Login Screen when running against a host that requires authentication
  if (hostStatus?.isPhpHost && hostStatus.authRequired && !hostStatus.authenticated) {
    return (
      <HostLoginScreen
        brandName={hostStatus.brandName || settings.brandName || 'سامانه کتابخانه'}
        subtitle={settings.organizationSubtitle || 'برای دسترسی به اطلاعات هاست وارد شوید'}
        hostApiUrl={settings.hostApiUrl}
        onLogin={handleHostLogin}
        onResetSuccess={(token, user, msg) => {
          setSavedHostAuthToken(token);
          setHostAuthToken(token);
          setHostStatus((prev) =>
            prev ? { ...prev, authenticated: true, username: user } : prev
          );
          showToast(msg);
        }}
      />
    );
  }

  const desktopNavItems: { id: AppModuleTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'داشبورد', icon: <LayoutDashboard size={18} /> },
    { id: 'loans', label: 'امانت کتاب', icon: <BookOpen size={18} /> },
    { id: 'pamphlets_diff', label: 'پایش جزوات', icon: <FileSpreadsheet size={18} /> },
    { id: 'catalog', label: 'کاتالوگ', icon: <Library size={18} /> },
    { id: 'personnel', label: 'پرسنل', icon: <Users size={18} /> },
    { id: 'reports', label: 'گزارش سوابق', icon: <ClipboardList size={18} /> },
  ];

  const mobileBottomTabs: { id: AppModuleTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'داشبورد', icon: <LayoutDashboard size={20} /> },
    { id: 'loans', label: 'امانت', icon: <BookOpen size={20} /> },
    { id: 'pamphlets_diff', label: 'جزوات', icon: <FileSpreadsheet size={20} /> },
    { id: 'catalog', label: 'کاتالوگ', icon: <Library size={20} /> },
    { id: 'personnel', label: 'پرسنل', icon: <Users size={20} /> },
  ];

  const isSecondaryMobileRoute =
    activeTab === 'reports' || activeTab === 'schema' || activeTab === 'settings';

  return (
    <div
      className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex"
      dir="rtl"
    >
      <input
        type="file"
        ref={baselineInputRef}
        onChange={handleBaselineFileUpload}
        accept=".xlsx,.xls,.csv"
        className="hidden"
      />
      <input
        type="file"
        ref={currentInputRef}
        onChange={handleCurrentFileUpload}
        accept=".xlsx,.xls,.csv"
        className="hidden"
      />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-60 shrink-0 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex-col justify-between sticky top-0 h-screen">
        <div>
          <div className="min-h-14 px-5 py-3 flex flex-col justify-center border-b border-slate-200 dark:border-slate-800">
            <span className="text-sm font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap truncate">
              {settings.brandName || 'سامانه کتابخانه'}
            </span>
            {settings.organizationSubtitle?.trim() && (
              <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {settings.organizationSubtitle}
              </span>
            )}
          </div>

          <nav className="p-3 space-y-1">
            {desktopNavItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-3 transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 dark:bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-3 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-slate-900 dark:bg-blue-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Settings size={16} />
            <span>تنظیمات و بسته توسعه</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('schema')}
            className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-3 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'schema'
                ? 'bg-slate-900 dark:bg-blue-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Sliders size={16} />
            <span>ستون‌های سفارشی</span>
          </button>

          <button
            type="button"
            onClick={handleResetAllData}
            className="w-full min-h-[38px] px-3 py-2 rounded-xl text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-3 transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw size={15} />
            <span>بازنشانی داده‌های نمونه</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Desktop Top Header */}
        <header className="hidden lg:flex h-14 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 items-center justify-between gap-8 sticky top-0 z-30">
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="text-sm font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
              {TAB_TITLES[activeTab]}
            </h1>
            {settings.brandName?.trim() && (
              <>
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {settings.brandName}
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={openQuickLoan}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Plus size={15} />
            <span>ثبت امانت جدید</span>
          </button>
        </header>

        {/* Mobile Top App Bar with Safe Area Inset */}
        <header className="lg:hidden bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30 pt-safe">
          <div className="h-12 px-4 flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              {isSecondaryMobileRoute && (
                <button
                  type="button"
                  onClick={() => setActiveTab('dashboard')}
                  className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center text-slate-700 dark:text-slate-300 cursor-pointer"
                  aria-label="بازگشت"
                >
                  <ArrowRight size={18} />
                </button>
              )}
              <div className="min-w-0">
                <h1 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate leading-tight">
                  {activeTab === 'dashboard'
                    ? settings.brandName || 'سامانه کتابخانه'
                    : TAB_TITLES[activeTab]}
                </h1>
                {activeTab === 'dashboard' && settings.organizationSubtitle?.trim() && (
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate leading-tight">
                    {settings.organizationSubtitle}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                aria-label="تنظیمات و بسته توسعه"
                title="تنظیمات و بسته توسعه"
                className="min-h-[36px] min-w-[36px] px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center cursor-pointer"
              >
                <Settings size={16} />
              </button>
              <button
                type="button"
                onClick={() => setShowScannerModal(true)}
                aria-label="ثبت کتاب با عکس"
                title="ثبت کتاب با عکس"
                className="min-h-[36px] min-w-[36px] px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center cursor-pointer"
              >
                <Camera size={16} />
              </button>
              <button
                type="button"
                onClick={openQuickLoan}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus size={14} />
                <span>امانت</span>
              </button>
            </div>
          </div>
        </header>

        {/* Workspace Content */}
        <main className="flex-1 px-4 py-4 pb-main-safe lg:p-6 lg:pb-8 max-w-6xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardOverviewView
              personnel={personnel}
              books={books}
              bookLoans={bookLoans}
              pamphlets={pamphlets}
              pamphletSummary={summary}
              onNavigateTab={setActiveTab}
              onReturnBookLoan={handleReturnBookLoan}
              onOpenScanner={() => setShowScannerModal(true)}
            />
          )}

          {activeTab === 'loans' && (
            <LibraryLoansView
              bookLoans={bookLoans}
              personnel={personnel}
              books={books}
              onAddLoan={handleAddBookLoan}
              onReturnLoan={handleReturnBookLoan}
              showModalExternal={showQuickLoanModal}
              onOpenModalExternal={() => setShowQuickLoanModal(true)}
              onCloseModalExternal={() => setShowQuickLoanModal(false)}
            />
          )}

          {activeTab === 'pamphlets_diff' && (
            <PamphletsHubView
              baselineRecords={baselineRecords}
              currentRecords={currentRecords}
              baselineFileName={baselineFileName}
              currentFileName={currentFileName}
              changes={changes}
              summary={summary}
              onTriggerBaselineUpload={() => baselineInputRef.current?.click()}
              onTriggerCurrentUpload={() => currentInputRef.current?.click()}
              onLoadDemo={handleLoadDemo}
              onReturnPamphlet={handleReturnPamphlet}
              onBorrowPamphlet={handleBorrowPamphlet}
              onAddPersonnelToSheet={(name, id, title) =>
                handleAddPersonnel({
                  personnelId: id,
                  fullName: name,
                  department: 'واحد عمومی',
                  phone: '—',
                  status: 'active',
                  currentPamphletLoan: title,
                })
              }
              onExportExcel={handleExportCurrent}
            />
          )}

          {activeTab === 'catalog' && (
            <CatalogView
              books={books}
              pamphlets={pamphlets}
              customFields={customFields}
              onAddBook={handleAddBook}
              onUpdateBook={handleUpdateBook}
              onDeleteBook={handleDeleteBook}
              onBulkAddBooks={handleBulkAddBooks}
              onAddPamphlet={handleAddPamphlet}
              onUpdatePamphlet={handleUpdatePamphlet}
              onDeletePamphlet={handleDeletePamphlet}
              onBulkAddPamphlets={handleBulkAddPamphlets}
              onOpenSchema={() => setActiveTab('schema')}
              onOpenScanner={() => setShowScannerModal(true)}
              onShowToast={showToast}
            />
          )}

          {activeTab === 'personnel' && (
            <PersonnelManagementView
              personnel={personnel}
              onAddPersonnel={handleAddPersonnel}
              onUpdatePersonnel={handleUpdatePersonnel}
              onDeletePersonnel={handleDeletePersonnel}
              onBulkAddPersonnel={handleBulkAddPersonnel}
              customFields={customFields}
              onShowToast={showToast}
            />
          )}

          {activeTab === 'reports' && (
            <AuditReportsView bookLoans={bookLoans} pamphletChanges={changes} />
          )}

          {activeTab === 'schema' && (
            <DynamicSchemaManager
              customFields={customFields}
              onAddField={(f) => setCustomFields((prev) => [...prev, f])}
              onRemoveField={(id) =>
                setCustomFields((prev) => prev.filter((f) => f.id !== id))
              }
              onBulkAddFields={(fields) =>
                setCustomFields((prev) => [...prev, ...fields])
              }
              onShowToast={showToast}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsDeploymentView
              settings={settings}
              onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
              onSaveSettings={handleSaveSettingsNow}
              onResetSettings={() => {
                setSettings(DEFAULT_APP_SETTINGS);
                showToast('تنظیمات ظاهر به حالت پیش‌فرض بازگشت.');
              }}
              snapshot={fullSnapshot}
              onImportSnapshot={applyImportedSnapshot}
              hostAuthToken={hostAuthToken}
              hostSyncStatusLabel={hostSyncStatusLabel}
              onHostLogout={handleHostLogout}
              onShowToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar with Safe Area Inset */}
      <nav
        aria-label="منوی موبایل"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="h-15 grid grid-cols-5 items-center">
          {mobileBottomTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`h-full flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-blue-600 font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {tab.icon}
                <span className="text-[11px] leading-none whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <BookPhotoScannerModal
        isOpen={showScannerModal}
        existingBooksCount={books.length}
        onClose={() => setShowScannerModal(false)}
        onRegisterBooks={(newBooks) => {
          handleBulkAddBooks(newBooks);
          setActiveTab('catalog');
          showToast(`${newBooks.length.toLocaleString('fa-IR')} کتاب از روی تصویر در کاتالوگ ثبت شد.`);
        }}
      />

      {/* Clean Toast */}
      {toastMessage && (
        <div className="fixed bottom-toast-safe lg:bottom-5 left-4 right-4 sm:right-auto sm:left-5 z-50 bg-slate-900 dark:bg-slate-800 text-white px-4 py-3 rounded-xl shadow-lg text-xs font-medium text-center sm:text-right border border-slate-700/50">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
