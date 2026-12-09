import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Database,
  ShieldCheck,
  Palette,
  Loader2,
  ArrowRight,
  Sun,
  Moon,
  PlugZap,
} from 'lucide-react';
import {
  AppSettings,
  ColorThemeId,
  AppearanceMode,
  DatabaseDriver,
  HostDatabaseConfig,
} from '../types';
import { COLOR_THEME_PRESETS } from '../utils/themePresets';
import {
  HostEnvironmentChecks,
  testHostDatabaseConnection,
} from '../utils/hostSync';

interface HostSetupWizardProps {
  initialSettings: AppSettings;
  checks?: HostEnvironmentChecks;
  isPreviewMode?: boolean;
  onExitPreview?: () => void;
  onCompleteInstall: (params: {
    username: string;
    email?: string;
    password: string;
    updateKey: string;
    dbConfig: HostDatabaseConfig;
    settingsPatch: Partial<AppSettings>;
  }) => Promise<{ ok: boolean; message: string }>;
}

export const HostSetupWizard: React.FC<HostSetupWizardProps> = ({
  initialSettings,
  checks,
  isPreviewMode = false,
  onExitPreview,
  onCompleteInstall,
}) => {
  // Host & Brand settings
  const [hostApiUrl, setHostApiUrl] = useState(
    initialSettings.hostApiUrl || 'https://LRC.zaiem-co.ir'
  );
  const [brandName, setBrandName] = useState(initialSettings.brandName || 'سامانه کتابخانه');
  const [organizationSubtitle, setOrganizationSubtitle] = useState(
    initialSettings.organizationSubtitle || 'مدیریت کتاب‌ها، جزوات و امانت'
  );
  const [colorTheme, setColorTheme] = useState<ColorThemeId>(initialSettings.colorTheme || 'blue');
  const [appearanceMode, setAppearanceMode] = useState<AppearanceMode>(
    initialSettings.appearanceMode || 'light'
  );
  const [githubRepoUrl, setGithubRepoUrl] = useState(
    initialSettings.githubRepoUrl || 'https://github.com/anashstudio/LRC-app'
  );

  // Database Configuration
  const [dbDriver, setDbDriver] = useState<DatabaseDriver>('mysql');
  const [dbHost, setDbHost] = useState('localhost');
  const [dbPort, setDbPort] = useState('3306');
  const [dbName, setDbName] = useState('');
  const [dbUser, setDbUser] = useState('');
  const [dbPass, setDbPass] = useState('');
  const [tablePrefix, setTablePrefix] = useState('lrc_');

  const [testingDb, setTestingDb] = useState(false);
  const [dbTestResult, setDbTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  // Admin Account
  const [username, setUsername] = useState(initialSettings.hostAdminUsername || 'admin');
  const [adminEmail, setAdminEmail] = useState(initialSettings.hostAdminEmail || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updateKey, setUpdateKey] = useState(initialSettings.hostUpdateKey || 'LIB-UPDATE-2026');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const currentDbConfig: HostDatabaseConfig = {
    driver: dbDriver,
    host: dbHost.trim() || 'localhost',
    port: dbPort.trim() || '3306',
    database: dbName.trim(),
    username: dbUser.trim(),
    password: dbPass,
    tablePrefix: tablePrefix.trim() || 'lrc_',
  };

  const handleTestDb = async () => {
    if (dbDriver === 'mysql' && (!dbName.trim() || !dbUser.trim())) {
      setDbTestResult({
        ok: false,
        message: 'برای تست اتصال MySQL، نام دیتابیس و نام کاربری دیتابیس را وارد کنید.',
      });
      return;
    }
    setTestingDb(true);
    setDbTestResult(null);
    const result = await testHostDatabaseConnection(
      hostApiUrl,
      currentDbConfig,
      undefined,
      updateKey
    );
    setDbTestResult(result);
    setTestingDb(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (dbDriver === 'mysql' && (!dbName.trim() || !dbUser.trim())) {
      setErrorMsg('نام دیتابیس و نام کاربری دیتابیس MySQL را وارد کنید.');
      return;
    }
    if (!username.trim()) {
      setErrorMsg('نام کاربری مدیر سامانه را وارد کنید.');
      return;
    }
    if (password.length < 4) {
      setErrorMsg('رمز عبور صفحه لاگین باید حداقل ۴ کاراکتر باشد.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('رمز عبور و تکرار آن یکسان نیستند.');
      return;
    }
    if (!updateKey.trim()) {
      setErrorMsg('کلید امنیتی بروزرسانی نباید خالی باشد.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await onCompleteInstall({
        username: username.trim(),
        email: adminEmail.trim(),
        password,
        updateKey: updateKey.trim(),
        dbConfig: currentDbConfig,
        settingsPatch: {
          hostApiUrl: hostApiUrl.trim() || 'https://LRC.zaiem-co.ir',
          brandName: brandName.trim() || 'سامانه کتابخانه',
          organizationSubtitle: organizationSubtitle.trim(),
          colorTheme,
          appearanceMode,
          githubRepoUrl: githubRepoUrl.trim() || 'https://github.com/anashstudio/LRC-app',
          hostAdminUsername: username.trim(),
          hostAdminEmail: adminEmail.trim(),
          hostUpdateKey: updateKey.trim(),
        },
      });
      if (!result.ok) {
        setErrorMsg(result.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const mysqlReady = checks?.pdoMysql !== false;
  const sqliteReady = checks?.pdoSqlite !== false;
  const storageWritable = checks?.storageWritable !== false;
  const configWritable = checks?.configWritable !== false;

  return (
    <div
      className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-6 px-4 sm:py-10 pt-safe pb-safe"
      dir="rtl"
    >
      <div className="max-w-2xl mx-auto space-y-5">
        {isPreviewMode && onExitPreview && (
          <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs">
            <span className="text-amber-900 dark:text-amber-200">
              در حال پیش‌نمایش صفحه نصب اولیه هاست هستید. پس از آپلود روی ساب‌دامین LRC.zaiem-co.ir این ویزارد در اولین ورود اجرا می‌شود.
            </span>
            <button
              type="button"
              onClick={onExitPreview}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 font-medium inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <ArrowRight size={14} />
              <span>بازگشت به سامانه</span>
            </button>
          </div>
        )}

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-7 space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              نصب و راه‌اندازی دیتابیس سامانه کتابخانه
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              اطلاعات دیتابیس هاست خود را وارد کرده و تست اتصال بگیرید. پس از نصب، تمام داده‌های وب و موبایل مستقیماً روی همین دیتابیس ذخیره می‌شوند.
            </p>
          </div>

          {/* Host Environment Checks */}
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-xs">
            <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
              <Database size={15} className="text-blue-600" />
              <span>وضعیت پیش‌نیازهای سرور</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                {mysqlReady ? (
                  <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle size={14} className="text-amber-600 shrink-0" />
                )}
                <span>افزونه PDO MySQL: {mysqlReady ? 'فعال' : 'غیرفعال'}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                {sqliteReady ? (
                  <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle size={14} className="text-amber-600 shrink-0" />
                )}
                <span>افزونه PDO SQLite: {sqliteReady ? 'فعال' : 'غیرفعال'}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                {configWritable ? (
                  <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle size={14} className="text-amber-600 shrink-0" />
                )}
                <span>دسترسی پوشه config/: {configWritable ? 'آماده نوشتن' : 'نیازمند دسترسی'}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                {storageWritable ? (
                  <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle size={14} className="text-amber-600 shrink-0" />
                )}
                <span>دسترسی پوشه storage/: {storageWritable ? 'آماده نوشتن' : 'نیازمند دسترسی'}</span>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 text-xs">
            {/* Step 1: Database Connection Setup & Test */}
            <div className="space-y-3.5">
              <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <Database size={15} className="text-blue-600" />
                <span>تنظیمات دیتابیس هاست</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setDbDriver('mysql');
                    setDbTestResult(null);
                  }}
                  className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                    dbDriver === 'mysql'
                      ? 'border-blue-600 bg-blue-50 text-blue-600 dark:bg-blue-950/50'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  MySQL / MariaDB (هاست)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDbDriver('sqlite');
                    setDbTestResult(null);
                  }}
                  className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                    dbDriver === 'sqlite'
                      ? 'border-blue-600 bg-blue-50 text-blue-600 dark:bg-blue-950/50'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  SQLite (فایلی روی هاست)
                </button>
              </div>

              {dbDriver === 'mysql' ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                        آدرس سرور دیتابیس (DB Host)
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        required
                        value={dbHost}
                        onChange={(e) => setDbHost(e.target.value)}
                        placeholder="localhost"
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-left text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                        پورت (Port)
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={dbPort}
                        onChange={(e) => setDbPort(e.target.value)}
                        placeholder="3306"
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-left text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                        نام دیتابیس (Database Name)
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        required
                        value={dbName}
                        onChange={(e) => setDbName(e.target.value)}
                        placeholder="zaiemco_lrc"
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-left text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                        پیشوند جداول (Prefix)
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={tablePrefix}
                        onChange={(e) => setTablePrefix(e.target.value)}
                        placeholder="lrc_"
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-left text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                        نام کاربری دیتابیس (DB User)
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        required
                        value={dbUser}
                        onChange={(e) => setDbUser(e.target.value)}
                        placeholder="zaiemco_user"
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-left text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                        رمز عبور دیتابیس (DB Password)
                      </label>
                      <input
                        type="password"
                        dir="ltr"
                        value={dbPass}
                        onChange={(e) => setDbPass(e.target.value)}
                        placeholder="••••••••"
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-left text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                  در حالت SQLite فایل دیتابیس به‌صورت خودکار در مسیر storage/library.sqlite ایجاد و همه جداول داخل آن ساخته می‌شوند.
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <button
                  type="button"
                  disabled={testingDb}
                  onClick={handleTestDb}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {testingDb ? <Loader2 size={15} className="animate-spin" /> : <PlugZap size={15} />}
                  <span>تست اتصال به دیتابیس</span>
                </button>
                {dbTestResult && (
                  <span
                    className={`text-xs font-medium ${
                      dbTestResult.ok
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {dbTestResult.message}
                  </span>
                )}
              </div>
            </div>

            {/* Step 2: Subdomain, Brand & Appearance */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3.5">
              <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <Palette size={15} className="text-blue-600" />
                <span>دامنه، هویت و ظاهر سامانه</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    آدرس ساب‌دامین سامانه
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    required
                    value={hostApiUrl}
                    onChange={(e) => setHostApiUrl(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-left text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    مخزن گیت‌هاب پروژه
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    value={githubRepoUrl}
                    onChange={(e) => setGithubRepoUrl(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-left text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    عنوان سامانه / کتابخانه
                  </label>
                  <input
                    type="text"
                    required
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    توضیح کوتاه زیرعنوان
                  </label>
                  <input
                    type="text"
                    value={organizationSubtitle}
                    onChange={(e) => setOrganizationSubtitle(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    رنگ اصلی رابط کاربری
                  </label>
                  <div className="flex items-center gap-2 flex-wrap">
                    {COLOR_THEME_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setColorTheme(preset.id)}
                        className={`min-h-[36px] px-2.5 py-1.5 rounded-lg border text-xs inline-flex items-center gap-1.5 cursor-pointer ${
                          colorTheme === preset.id
                            ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 font-semibold'
                            : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: preset.swatchHex }}
                        />
                        <span>{preset.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    حالت نمایش پیش‌فرض
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setAppearanceMode('light')}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                        appearanceMode === 'light'
                          ? 'border-blue-600 bg-blue-50 text-blue-600 dark:bg-blue-950/50'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <Sun size={14} />
                      <span>روشن</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAppearanceMode('dark')}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                        appearanceMode === 'dark'
                          ? 'border-blue-600 bg-blue-50 text-blue-600 dark:bg-blue-950/50'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <Moon size={14} />
                      <span>تیره</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 3: Security & Admin Account */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3.5">
              <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <ShieldCheck size={15} className="text-blue-600" />
                <span>حساب مدیر صفحه لاگین و کلید همگام‌سازی موبایل</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    نام کاربری مدیر
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    کلید امنیتی همگام‌سازی (Update Key)
                  </label>
                  <input
                    type="text"
                    required
                    value={updateKey}
                    onChange={(e) => setUpdateKey(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  ایمیل مدیر (برای بازیابی رمز عبور در صفحه ورود)
                </label>
                <input
                  type="email"
                  dir="ltr"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@zaiem-co.ir"
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-left text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    رمز عبور ورود به سامانه
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    placeholder="حداقل ۴ کاراکتر"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    تکرار رمز عبور
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    placeholder="رمز عبور را مجدداً وارد کنید"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
              <span>
                {isPreviewMode
                  ? 'آزمایش نصب و ساخت جداول (حالت پیش‌نمایش)'
                  : 'نصب جداول دیتابیس، ذخیره تنظیمات و ورود به سامانه'}
              </span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
