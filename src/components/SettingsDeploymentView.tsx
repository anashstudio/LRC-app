import React, { useState, useRef } from 'react';
import {
  Palette,
  PackageCheck,
  Smartphone,
  Download,
  Check,
  Sun,
  Moon,
  Upload,
  Link2,
  Loader2,
  RotateCcw,
  Rocket,
  Mail,
} from 'lucide-react';
import { AppSettings } from '../types';
import { COLOR_THEME_PRESETS, DEFAULT_APP_SETTINGS } from '../utils/themePresets';
import {
  LibraryFullSnapshot,
  testHostConnection,
  pushSnapshotToHost,
  pullSnapshotFromHost,
  deployPanelToHost,
  uploadUpdateZipToHost,
} from '../utils/hostSync';

interface SettingsDeploymentViewProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onSaveSettings: () => Promise<void> | void;
  onResetSettings: () => void;
  snapshot: LibraryFullSnapshot;
  onImportSnapshot: (data: Partial<LibraryFullSnapshot>) => void;
  hostAuthToken: string;
  hostSyncStatusLabel?: string;
  onHostLogout?: () => void;
  onShowToast: (msg: string) => void;
}

type SettingsSectionTab = 'appearance' | 'development';

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const SettingsDeploymentView: React.FC<SettingsDeploymentViewProps> = ({
  settings,
  onUpdateSettings,
  onSaveSettings,
  onResetSettings,
  snapshot,
  onImportSnapshot,
  hostAuthToken,
  hostSyncStatusLabel,
  onHostLogout,
  onShowToast,
}) => {
  const [section, setSection] = useState<SettingsSectionTab>('appearance');

  // Development Package State
  const [includeFrontendInUpdate, setIncludeFrontendInUpdate] = useState(true);
  const [includeDataInUpdate, setIncludeDataInUpdate] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [hostStatusMessage, setHostStatusMessage] = useState<string>('');

  // Android Native Wrapper Config (Live Linked to Host)
  const [androidAppName, setAndroidAppName] = useState(settings.brandName || 'سامانه کتابخانه');
  const [androidAppNameEdited, setAndroidAppNameEdited] = useState(false);
  const [androidAppId, setAndroidAppId] = useState('ir.zaiemco.lrc');

  const effectiveAndroidAppName = androidAppNameEdited
    ? androidAppName
    : settings.brandName || 'سامانه کتابخانه';

  const jsonImportRef = useRef<HTMLInputElement>(null);
  const updateZipInputRef = useRef<HTMLInputElement>(null);

  const downloadZipFromApi = async (
    endpoint: string,
    payload: Record<string, unknown>,
    filename: string,
    actionKey: string,
    successToast: string
  ) => {
    setBusyAction(actionKey);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const err = await response.json().catch(() => null);
        throw new Error(err?.error || 'خطا در آماده‌سازی بسته.');
      }
      const blob = await response.blob();
      triggerBlobDownload(blob, filename);
      onShowToast(successToast);
    } catch (err: unknown) {
      onShowToast(err instanceof Error ? err.message : 'خطا در دریافت فایل.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportJsonBackup = () => {
    const fullBackup: LibraryFullSnapshot = {
      ...snapshot,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(fullBackup, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    triggerBlobDownload(blob, 'library-backup.json');
    onShowToast('فایل پشتیبان کامل (JSON) دانلود شد.');
  };

  const handleImportJsonBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<LibraryFullSnapshot>;
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('ساختار فایل پشتیبان معتبر نیست.');
      }
      onImportSnapshot(parsed);
      onShowToast('تنظیمات و اطلاعات فایل پشتیبان بازیابی شد.');
    } catch {
      onShowToast('خطا در خواندن فایل پشتیبان JSON.');
    }
  };

  const handleUploadUpdateZip = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusyAction('upload-zip');
    try {
      const res = await uploadUpdateZipToHost(
        settings.hostApiUrl,
        settings.hostUpdateKey,
        file,
        includeDataInUpdate,
        hostAuthToken
      );
      setHostStatusMessage(res.message);
      onShowToast(res.message);
      if (res.ok && includeFrontendInUpdate && window.location.hostname === 'LRC.zaiem-co.ir') {
        window.setTimeout(() => window.location.reload(), 1200);
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleTestHost = async () => {
    setBusyAction('test-host');
    const result = await testHostConnection(settings.hostApiUrl);
    setHostStatusMessage(result.message);
    onShowToast(result.message);
    setBusyAction(null);
  };

  const handlePushHost = async () => {
    setBusyAction('push-host');
    const result = await pushSnapshotToHost(
      settings.hostApiUrl,
      settings.hostUpdateKey,
      snapshot,
      hostAuthToken
    );
    setHostStatusMessage(result.message);
    onShowToast(result.message);
    setBusyAction(null);
  };

  const handlePullHost = async () => {
    setBusyAction('pull-host');
    const result = await pullSnapshotFromHost(
      settings.hostApiUrl,
      settings.hostUpdateKey,
      hostAuthToken
    );
    if (result.ok && result.data) {
      onImportSnapshot(result.data);
    }
    setHostStatusMessage(result.message);
    onShowToast(result.message);
    setBusyAction(null);
  };

  const handleDirectDeployHost = async () => {
    setBusyAction('deploy-host');
    const result = await deployPanelToHost({
      settings,
      customFields: snapshot.customFields,
      includeFrontendBuild: includeFrontendInUpdate,
      includeDataSnapshot: includeDataInUpdate,
      snapshotData: includeDataInUpdate ? snapshot : undefined,
    });
    setHostStatusMessage(result.message);
    onShowToast(result.message);
    setBusyAction(null);
  };

  return (
    <div className="space-y-5">
      <input
        ref={jsonImportRef}
        type="file"
        accept=".json"
        onChange={handleImportJsonBackup}
        className="hidden"
      />
      <input
        ref={updateZipInputRef}
        type="file"
        accept=".zip"
        onChange={handleUploadUpdateZip}
        className="hidden"
      />

      {/* Clean 2-Tab Navigation */}
      <div className="bg-slate-100 dark:bg-slate-900 p-1 rounded-xl grid grid-cols-2 gap-1 border border-slate-200 dark:border-slate-800 max-w-xl">
        <button
          type="button"
          onClick={() => setSection('appearance')}
          className={`min-h-[42px] px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
            section === 'appearance'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Palette size={15} />
          <span>ظاهر و حساب مدیر</span>
        </button>

        <button
          type="button"
          onClick={() => setSection('development')}
          className={`min-h-[42px] px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
            section === 'development'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <PackageCheck size={15} />
          <span>بسته توسعه و همگام‌سازی</span>
        </button>
      </div>

      {/* 1. APPEARANCE, IDENTITY & RECOVERY EMAIL */}
      {section === 'appearance' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  هویت، رنگ‌بندی و حساب بازیابی
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  تغییرات بلافاصله در وب و اپ موبایل متصل اعمال می‌شوند
                </p>
              </div>
              <button
                type="button"
                onClick={onResetSettings}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw size={13} />
                <span>پیش‌فرض</span>
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  عنوان سامانه (نمایش در هدر و منو)
                </label>
                <input
                  type="text"
                  value={settings.brandName}
                  onChange={(e) => onUpdateSettings({ brandName: e.target.value })}
                  placeholder={DEFAULT_APP_SETTINGS.brandName}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  توضیح کوتاه زیرعنوان سازمان / کتابخانه
                </label>
                <input
                  type="text"
                  value={settings.organizationSubtitle}
                  onChange={(e) => onUpdateSettings({ organizationSubtitle: e.target.value })}
                  placeholder={DEFAULT_APP_SETTINGS.organizationSubtitle}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    نام کاربری مدیر
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={settings.hostAdminUsername}
                    onChange={(e) => onUpdateSettings({ hostAdminUsername: e.target.value })}
                    placeholder="admin"
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-left text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    ایمیل بازیابی رمز عبور مدیر
                  </label>
                  <div className="relative">
                    <Mail
                      size={14}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="email"
                      dir="ltr"
                      value={settings.hostAdminEmail || ''}
                      onChange={(e) => onUpdateSettings({ hostAdminEmail: e.target.value })}
                      placeholder="admin@zaiem-co.ir"
                      className="w-full min-h-[42px] pl-3 pr-9 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-left text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Color Palette Selector */}
            <div className="space-y-2.5">
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                سبک رنگی اصلی (Accent Theme)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {COLOR_THEME_PRESETS.map((preset) => {
                  const active = settings.colorTheme === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onUpdateSettings({ colorTheme: preset.id })}
                      className={`min-h-[48px] px-3 py-2 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        active
                          ? 'border-slate-900 dark:border-white bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span
                          className="w-4 h-4 rounded-full shrink-0 border border-black/10"
                          style={{ backgroundColor: preset.swatchHex }}
                        />
                        <span className="truncate">{preset.label}</span>
                      </span>
                      {active && <Check size={14} className="shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={async () => {
                  setBusyAction('save-settings');
                  try {
                    await onSaveSettings();
                  } finally {
                    setBusyAction(null);
                  }
                }}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                {busyAction === 'save-settings' ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Check size={15} />
                )}
                <span>ذخیره و اعمال مستقیم تنظیمات روی هاست و موبایل</span>
              </button>
            </div>
          </section>

          <section className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-5">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                حالت نمایش و پشتیبان‌گیری
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                تنظیم تم روشن/تیره، تراکم جداول و انتقال فایل پشتیبان
              </p>
            </div>

            {/* Light / Dark Mode */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onUpdateSettings({ appearanceMode: 'light' })}
                className={`min-h-[52px] px-4 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                  settings.appearanceMode === 'light'
                    ? 'border-blue-600 bg-blue-50 text-blue-600 dark:bg-blue-600/15'
                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <Sun size={16} />
                <span>حالت روشن (روز)</span>
              </button>

              <button
                type="button"
                onClick={() => onUpdateSettings({ appearanceMode: 'dark' })}
                className={`min-h-[52px] px-4 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                  settings.appearanceMode === 'dark'
                    ? 'border-blue-600 bg-blue-50 text-blue-600 dark:bg-blue-600/15'
                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <Moon size={16} />
                <span>حالت تیره (شب)</span>
              </button>
            </div>

            {/* Compact Mode */}
            <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  نمایش فشرده جداول (Compact Mode)
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  کاهش ارتفاع ردیف‌ها برای نمایش رکوردهای بیشتر در صفحه
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.compactMode}
                onChange={(e) => onUpdateSettings({ compactMode: e.target.checked })}
                className="w-4 h-4 rounded text-blue-600"
              />
            </label>

            {/* Backup & Restore */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                پشتیبان‌گیری و انتقال تنظیمات و داده‌ها (JSON)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleExportJsonBackup}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download size={15} />
                  <span>خروجی پشتیبان کامل</span>
                </button>
                <button
                  type="button"
                  onClick={() => jsonImportRef.current?.click()}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Upload size={15} />
                  <span>بازیابی فایل پشتیبان</span>
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* 2. UNIFIED DEVELOPMENT PACKAGE & LIVE HOST/MOBILE SYNC (NO INSTALL OPTIONS OR GUIDES) */}
      {section === 'development' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Development Bundle Push / Upload */}
          <section className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                بسته توسعه و انتشار هم‌زمان وب و موبایل
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                هر تغییری در کد، ظاهر، ستون‌های سفارشی یا امکانات را از همین‌جا اعمال کنید تا بدون نیاز به ورود مجدد به هاست یا بازسازی اپ، در نسخه وب و اپلیکیشن اندروید به‌روزرسانی شود.
              </p>
            </div>

            <div className="space-y-2.5 text-xs">
              <label className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeFrontendInUpdate}
                  onChange={(e) => setIncludeFrontendInUpdate(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600"
                />
                <span>شامل فایل‌های جدید رابط کاربری، کدها و هسته هاست</span>
              </label>

              <label className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeDataInUpdate}
                  onChange={(e) => setIncludeDataInUpdate(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600"
                />
                <span>همگام‌سازی کامل داده‌های کتاب، پرسنل و امانت فعلی با دیتابیس</span>
              </label>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handleDirectDeployHost}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {busyAction === 'deploy-host' ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Rocket size={16} />
                )}
                <span>ارسال و اعمال مستقیم بسته توسعه روی هاست و موبایل</span>
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => updateZipInputRef.current?.click()}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
                >
                  {busyAction === 'upload-zip' ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Upload size={15} />
                  )}
                  <span>آپلود بسته توسعه (ZIP)</span>
                </button>

                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() =>
                    downloadZipFromApi(
                      '/api/packages/host-update',
                      {
                        settings,
                        customFields: snapshot.customFields,
                        includeFrontendBuild: includeFrontendInUpdate,
                        includeDataSnapshot: includeDataInUpdate,
                        snapshotData: includeDataInUpdate ? snapshot : undefined,
                      },
                      'library-update-pack.zip',
                      'host-update',
                      'فایل بسته توسعه (library-update-pack.zip) دانلود شد.'
                    )
                  }
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-medium flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
                >
                  {busyAction === 'host-update' ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Download size={15} />
                  )}
                  <span>دانلود بسته توسعه (ZIP)</span>
                </button>
              </div>
            </div>

            {/* Native Mobile APK Wrapper Export (Only when native Capacitor config changes) */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                <Smartphone size={15} className="text-blue-600" />
                <span>بسته خروجی بومی اندروید (متصل زنده به هاست)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <input
                  type="text"
                  value={effectiveAndroidAppName}
                  onChange={(e) => {
                    setAndroidAppNameEdited(true);
                    setAndroidAppName(e.target.value);
                  }}
                  placeholder="نام اپلیکیشن در گوشی"
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={androidAppId}
                  onChange={(e) => setAndroidAppId(e.target.value)}
                  placeholder="ir.zaiemco.lrc"
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-left text-slate-900 dark:text-slate-100"
                />
              </div>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() =>
                  downloadZipFromApi(
                    '/api/packages/android-github-kit',
                    {
                      settings,
                      customFields: snapshot.customFields,
                      appId: androidAppId,
                      appName: effectiveAndroidAppName,
                      useHostServerUrl: true,
                      githubRepoUrl: settings.githubRepoUrl,
                    },
                    'lrc-app-android-github-kit.zip',
                    'android-kit',
                    'بسته به‌روزشده اندروید (متصل زنده به هاست) دانلود شد.'
                  )
                }
                className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-medium flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {busyAction === 'android-kit' ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Smartphone size={15} />
                )}
                <span>دریافت بسته بومی اندروید (فقط برای بروزرسانی پوسته APK)</span>
              </button>
            </div>
          </section>

          {/* Live Host Database Sync */}
          <section className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  همگام‌سازی زنده با دیتابیس هاست
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  اتصال مستقیم اپلیکیشن موبایل و پنل وب به دیتابیس مشترک برای ذخیره و دریافت لحظه‌ای داده‌ها.
                </p>
              </div>
              {onHostLogout && hostAuthToken && (
                <button
                  type="button"
                  onClick={onHostLogout}
                  className="min-h-[34px] px-3 py-1 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                >
                  خروج از حساب
                </button>
              )}
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  آدرس سامانه روی هاست
                </label>
                <div className="relative">
                  <Link2 size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="url"
                    dir="ltr"
                    value={settings.hostApiUrl}
                    onChange={(e) => onUpdateSettings({ hostApiUrl: e.target.value })}
                    placeholder="https://LRC.zaiem-co.ir"
                    className="w-full min-h-[42px] pl-3 pr-9 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-left text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  کلید امنیتی همگام‌سازی و توسعه (Update Key)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={settings.hostUpdateKey}
                  onChange={(e) => onUpdateSettings({ hostUpdateKey: e.target.value })}
                  placeholder="LIB-UPDATE-2026"
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-left text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  همگام‌سازی خودکار تغییرات با دیتابیس
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  ذخیره فوری کتاب‌ها، امانت‌ها و تنظیمات روی دیتابیس هاست
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.autoSyncHost}
                onChange={(e) => onUpdateSettings({ autoSyncHost: e.target.checked })}
                className="w-4 h-4 rounded text-blue-600"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handleTestHost}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                {busyAction === 'test-host' ? 'در حال بررسی...' : 'تست اتصال'}
              </button>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handlePushHost}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
              >
                {busyAction === 'push-host' ? 'در حال ارسال...' : 'ارسال داده‌ها'}
              </button>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handlePullHost}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                {busyAction === 'pull-host' ? 'در حال دریافت...' : 'دریافت داده‌ها'}
              </button>
            </div>

            {(hostStatusMessage || hostSyncStatusLabel) && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                {hostStatusMessage && <div>{hostStatusMessage}</div>}
                {hostSyncStatusLabel && (
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {hostSyncStatusLabel}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
