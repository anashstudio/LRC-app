import {
  AppSettings,
  BookItem,
  BookLoanRecord,
  CustomFieldDefinition,
  HostDatabaseConfig,
  PamphletMasterItem,
  PamphletRecord,
  PersonnelProfile,
} from '../types';

export interface LibraryFullSnapshot {
  personnel: PersonnelProfile[];
  books: BookItem[];
  bookLoans: BookLoanRecord[];
  pamphlets: PamphletMasterItem[];
  customFields: CustomFieldDefinition[];
  baselineRecords: PamphletRecord[];
  currentRecords: PamphletRecord[];
  settings: AppSettings;
  exportedAt?: string;
}

export interface HostEnvironmentChecks {
  phpVersion?: string;
  pdoMysql?: boolean;
  pdoSqlite?: boolean;
  storageDriver?: 'mysql' | 'sqlite' | 'json';
  dbConfigured?: boolean;
  storageWritable?: boolean;
  configWritable?: boolean;
  zipArchiveReady?: boolean;
}

export interface HostAuthStatus {
  isPhpHost: boolean;
  installed: boolean;
  authRequired: boolean;
  authenticated: boolean;
  username?: string;
  brandName?: string;
  checks?: HostEnvironmentChecks;
}

export const HOST_AUTH_TOKEN_KEY = 'lib_host_auth_token_v1';

export function getSavedHostAuthToken(): string {
  try {
    return window.localStorage.getItem(HOST_AUTH_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setSavedHostAuthToken(token: string): void {
  try {
    if (token) {
      window.localStorage.setItem(HOST_AUTH_TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(HOST_AUTH_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function normalizeHostBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export function buildHostApiEndpoint(hostApiUrl: string, action: string): string {
  const base = normalizeHostBaseUrl(hostApiUrl);
  if (!base) {
    return `./api.php?action=${encodeURIComponent(action)}`;
  }

  try {
    if (typeof window !== 'undefined' && /^https?:\/\//i.test(base)) {
      const parsed = new URL(base);
      if (parsed.hostname.toLowerCase() === window.location.hostname.toLowerCase()) {
        const cleanPath = parsed.pathname.replace(/\/+$/, '');
        if (cleanPath && cleanPath !== '/') {
          return `${cleanPath}/api.php?action=${encodeURIComponent(action)}`;
        }
        return `./api.php?action=${encodeURIComponent(action)}`;
      }
    }
  } catch {
    // Keep explicit base URL
  }

  if (base.endsWith('.php')) {
    return `${base}?action=${encodeURIComponent(action)}`;
  }
  return `${base}/api.php?action=${encodeURIComponent(action)}`;
}

export async function checkHostAuthStatus(
  hostApiUrl: string,
  authToken?: string
): Promise<HostAuthStatus> {
  try {
    const endpoint = buildHostApiEndpoint(hostApiUrl, 'auth_status');
    const res = await fetch(endpoint, {
      method: 'GET',
      headers: authToken ? { 'X-Auth-Token': authToken } : undefined,
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { isPhpHost: false, installed: true, authRequired: false, authenticated: true };
    }
    const data = await res.json();
    if (data?.ok && data?.isPhpHost) {
      return {
        isPhpHost: true,
        installed: data.installed !== false,
        authRequired: Boolean(data.authRequired),
        authenticated: Boolean(data.authenticated),
        username: data.username || undefined,
        brandName: data.brandName || undefined,
        checks: data.checks || undefined,
      };
    }
    return { isPhpHost: false, installed: true, authRequired: false, authenticated: true };
  } catch {
    return { isPhpHost: false, installed: true, authRequired: false, authenticated: true };
  }
}

export async function testHostDatabaseConnection(
  hostApiUrl: string,
  dbConfig: HostDatabaseConfig,
  authToken?: string,
  updateKey?: string
): Promise<{ ok: boolean; message: string }> {
  try {
    const endpoint = buildHostApiEndpoint(hostApiUrl, 'test_db');
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (authToken) headers['X-Auth-Token'] = authToken;
    if (updateKey) headers['X-Update-Key'] = updateKey;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(dbConfig),
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        message: 'فایل api.php روی هاست یافت نشد. در پیش‌نمایش فعلی ارتباط زنده با دیتابیس هاست پس از آپلود روی LRC.zaiem-co.ir فعال می‌شود.',
      };
    }
    const data = await res.json();
    if (res.ok && data?.ok) {
      return { ok: true, message: data.message || 'اتصال به دیتابیس با موفقیت برقرار شد.' };
    }
    return { ok: false, message: data?.error || 'برقراری اتصال به دیتابیس ناموفق بود.' };
  } catch {
    return {
      ok: false,
      message: 'ارتباط با سرور هاست برقرار نشد. پس از آپلود روی LRC.zaiem-co.ir دوباره تست کنید.',
    };
  }
}

export async function completeHostInstallation(
  hostApiUrl: string,
  payload: {
    username: string;
    email?: string;
    password: string;
    updateKey: string;
    dbConfig: HostDatabaseConfig;
    settings: AppSettings;
    snapshot: LibraryFullSnapshot;
  }
): Promise<{ ok: boolean; token?: string; username?: string; message: string }> {
  try {
    const endpoint = buildHostApiEndpoint(hostApiUrl, 'complete_install');
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok && data?.ok && data?.token) {
      return {
        ok: true,
        token: data.token,
        username: data.username,
        message: 'نصب اولیه دیتابیس و راه‌اندازی سامانه روی هاست با موفقیت تکمیل شد.',
      };
    }
    return { ok: false, message: data?.error || 'خطا در تکمیل نصب اولیه و ساخت جداول دیتابیس.' };
  } catch {
    return { ok: false, message: 'برقراری ارتباط با فایل api.php روی هاست ناموفق بود.' };
  }
}

export async function loginToHost(
  hostApiUrl: string,
  username: string,
  password: string
): Promise<{ ok: boolean; token?: string; username?: string; message: string }> {
  try {
    const endpoint = buildHostApiEndpoint(hostApiUrl, 'login');
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (res.ok && data?.ok && data?.token) {
      return {
        ok: true,
        token: data.token,
        username: data.username,
        message: 'ورود به سامانه با موفقیت انجام شد.',
      };
    }
    return { ok: false, message: data?.error || 'نام کاربری یا رمز عبور نادرست است.' };
  } catch {
    return { ok: false, message: 'برقراری ارتباط با سرور هاست ناموفق بود.' };
  }
}

export async function testHostConnection(hostApiUrl: string): Promise<{ ok: boolean; message: string }> {
  try {
    const endpoint = buildHostApiEndpoint(hostApiUrl, 'ping');
    const res = await fetch(endpoint, { method: 'GET' });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { ok: false, message: 'آدرس واردشده به فایل api.php هاست متصل نیست.' };
    }
    const data = await res.json();
    if (res.ok && data?.ok) {
      const driver =
        data.storageDriver === 'mysql'
          ? 'دیتابیس MySQL روی هاست فعال است'
          : data.storageDriver === 'sqlite'
          ? 'دیتابیس SQLite روی هاست فعال است'
          : 'هاست متصل است (نصب اولیه دیتابیس هنوز انجام نشده)';
      return { ok: true, message: `اتصال برقرار شد (${driver}).` };
    }
    return { ok: false, message: data?.error || 'پاسخ معتبری از هاست دریافت نشد.' };
  } catch {
    return { ok: false, message: 'عدم دسترسی به آدرس هاست یا مسدودیت CORS.' };
  }
}

export async function pushSnapshotToHost(
  hostApiUrl: string,
  updateKey: string,
  snapshot: LibraryFullSnapshot,
  authToken?: string
): Promise<{ ok: boolean; authRequired?: boolean; message: string }> {
  try {
    const endpoint = buildHostApiEndpoint(hostApiUrl, 'save');
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Update-Key': updateKey,
    };
    if (authToken) {
      headers['X-Auth-Token'] = authToken;
    }
    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(snapshot),
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { ok: false, message: 'پاسخ معتبری از سرویس هاست دریافت نشد.' };
    }
    const data = await res.json();
    if (res.ok && data?.ok) {
      return { ok: true, message: 'تمام داده‌ها و تنظیمات روی دیتابیس هاست ذخیره شد.' };
    }
    return {
      ok: false,
      authRequired: Boolean(data?.authRequired || res.status === 401),
      message: data?.error || 'خطا در ذخیره اطلاعات روی هاست.',
    };
  } catch {
    return { ok: false, message: 'ارتباط با هاست برقرار نشد.' };
  }
}

export async function pullSnapshotFromHost(
  hostApiUrl: string,
  updateKey?: string,
  authToken?: string
): Promise<{ ok: boolean; authRequired?: boolean; data?: Partial<LibraryFullSnapshot>; message: string }> {
  try {
    const endpoint = buildHostApiEndpoint(hostApiUrl, 'state');
    const headers: Record<string, string> = {};
    if (authToken) headers['X-Auth-Token'] = authToken;
    if (updateKey) headers['X-Update-Key'] = updateKey;

    const res = await fetch(endpoint, {
      method: 'GET',
      headers: Object.keys(headers).length ? headers : undefined,
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { ok: false, message: 'آدرس واردشده فایل api.php هاست نیست.' };
    }
    const data = await res.json();
    if (res.ok && data?.ok) {
      return {
        ok: true,
        data: (data.data || undefined) as Partial<LibraryFullSnapshot> | undefined,
        message: data.data
          ? 'اطلاعات و تنظیمات از دیتابیس هاست دریافت و اعمال شد.'
          : 'اتصال برقرار شد؛ هنوز داده‌ای روی دیتابیس هاست ثبت نشده است.',
      };
    }
    return {
      ok: false,
      authRequired: Boolean(data?.authRequired || res.status === 401),
      message: data?.error || 'داده‌ای روی هاست یافت نشد.',
    };
  } catch {
    return { ok: false, message: 'دریافت اطلاعات از هاست ناموفق بود.' };
  }
}

export function isCapacitorNative(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean };
  };
  if (typeof win.Capacitor?.isNativePlatform === 'function') {
    try {
      if (win.Capacitor.isNativePlatform()) return true;
    } catch {
      // Fallback to protocol detection
    }
  }
  return (
    window.location.protocol === 'capacitor:' ||
    window.location.protocol === 'file:'
  );
}

export async function fetchHostPublicConfig(
  hostApiUrl: string
): Promise<{
  ok: boolean;
  settings?: Partial<AppSettings>;
  customFields?: CustomFieldDefinition[];
}> {
  try {
    const endpoint = buildHostApiEndpoint(hostApiUrl, 'config');
    const res = await fetch(endpoint, { method: 'GET' });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { ok: false };
    }
    const data = await res.json();
    if (!data || data.ok === false) {
      return { ok: false };
    }
    return {
      ok: true,
      settings:
        data.settings && typeof data.settings === 'object'
          ? (data.settings as Partial<AppSettings>)
          : undefined,
      customFields: Array.isArray(data.customFields)
        ? (data.customFields as CustomFieldDefinition[])
        : undefined,
    };
  } catch {
    return { ok: false };
  }
}

export interface DeployPanelResult {
  ok: boolean;
  updatedFiles?: number;
  dbSynced?: boolean;
  storageDriver?: string;
  message: string;
}

export async function deployPanelToHost(payload: {
  settings: AppSettings;
  customFields: CustomFieldDefinition[];
  includeFrontendBuild: boolean;
  includeDataSnapshot: boolean;
  snapshotData?: LibraryFullSnapshot;
}): Promise<DeployPanelResult> {
  try {
    const response = await fetch('/api/packages/deploy-to-host', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        message: 'سرور پنل توسعه در دسترس نیست. ارسال مستقیم فقط از محیط پنل توسعه انجام می‌شود.',
      };
    }
    const data = (await response.json()) as DeployPanelResult;
    return {
      ok: Boolean(response.ok && data?.ok),
      updatedFiles: data?.updatedFiles,
      dbSynced: data?.dbSynced,
      storageDriver: data?.storageDriver,
      message: data?.message || 'نتیجه نامشخص از سرور پنل توسعه.',
    };
  } catch {
    return {
      ok: false,
      message: 'ارتباط با سرویس ارسال مستقیم پنل توسعه برقرار نشد.',
    };
  }
}

export async function forgotPasswordHost(
  hostApiUrl: string,
  identifier: string
): Promise<{ ok: boolean; message: string }> {
  try {
    const endpoint = buildHostApiEndpoint(hostApiUrl, 'forgot_password');
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { ok: false, message: 'پاسخ معتبری از سرویس بازیابی رمز دریافت نشد.' };
    }
    const data = await res.json();
    if (res.ok && data?.ok) {
      return {
        ok: true,
        message: data.message || 'کد بازیابی رمز عبور به ایمیل مدیر ارسال شد.',
      };
    }
    return { ok: false, message: data?.error || 'ارسال ایمیل بازیابی ناموفق بود.' };
  } catch {
    return { ok: false, message: 'برقراری ارتباط با سرور برای بازیابی رمز ناموفق بود.' };
  }
}

export async function resetPasswordHost(
  hostApiUrl: string,
  identifier: string,
  code: string,
  newPassword: string
): Promise<{ ok: boolean; token?: string; username?: string; message: string }> {
  try {
    const endpoint = buildHostApiEndpoint(hostApiUrl, 'reset_password');
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, code, newPassword }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { ok: false, message: 'پاسخ معتبری از سرور دریافت نشد.' };
    }
    const data = await res.json();
    if (res.ok && data?.ok && data?.token) {
      return {
        ok: true,
        token: data.token,
        username: data.username,
        message: data.message || 'رمز عبور جدید با موفقیت ثبت شد.',
      };
    }
    return { ok: false, message: data?.error || 'کد تایید نامعتبر یا منقضی شده است.' };
  } catch {
    return { ok: false, message: 'خطا در برقراری ارتباط با سرور هاست.' };
  }
}

export async function uploadUpdateZipToHost(
  hostApiUrl: string,
  updateKey: string,
  zipFile: File,
  syncData: boolean,
  authToken?: string
): Promise<DeployPanelResult> {
  try {
    const endpoint = buildHostApiEndpoint(hostApiUrl, 'apply_update');
    const formData = new FormData();
    formData.append('package', zipFile);
    formData.append('sync_data', syncData ? '1' : '0');

    const headers: Record<string, string> = {};
    if (updateKey.trim()) headers['X-Update-Key'] = updateKey.trim();
    if (authToken) headers['X-Auth-Token'] = authToken;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: formData,
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        message: 'فایل api.php روی هاست یافت نشد یا پاسخ معتبری برنگرداند.',
      };
    }
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      updatedFiles?: number;
      dbSynced?: boolean;
      storageDriver?: string;
      message?: string;
    };
    if (res.ok && data?.ok) {
      return {
        ok: true,
        updatedFiles: data.updatedFiles,
        dbSynced: data.dbSynced,
        storageDriver: data.storageDriver,
        message:
          data.message ||
          'بسته توسعه با موفقیت روی هاست اعمال و همگام‌سازی شد.',
      };
    }
    return {
      ok: false,
      message: data?.error || 'خطا در اعمال فایل بسته توسعه روی هاست.',
    };
  } catch {
    return {
      ok: false,
      message: 'ارتباط با هاست برای آپلود بسته توسعه برقرار نشد.',
    };
  }
}

