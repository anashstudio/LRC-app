import { AppSettings, ColorThemeId } from '../types';

export const DEFAULT_APP_SETTINGS: AppSettings = {
  "brandName": "سامانه کتابخانه",
  "organizationSubtitle": "مدیریت کتاب‌ها، جزوات و امانت",
  "colorTheme": "blue",
  "appearanceMode": "light",
  "compactMode": false,
  "hostApiUrl": "https://LRC.zaiem-co.ir",
  "hostUpdateKey": "LIB-UPDATE-2026",
  "autoSyncHost": true,
  "hostAdminUsername": "admin",
  "hostAdminEmail": "",
  "githubRepoUrl": "https://github.com/anashstudio/LRC-app"
};

export interface ColorThemeOption {
  id: ColorThemeId;
  label: string;
  swatchHex: string;
  softHex: string;
}

export const COLOR_THEME_PRESETS: ColorThemeOption[] = [
  { id: 'blue', label: 'آبی کلاسیک', swatchHex: '#2563eb', softHex: '#eff6ff' },
  { id: 'emerald', label: 'سبز زمردی', swatchHex: '#059669', softHex: '#ecfdf5' },
  { id: 'indigo', label: 'سرمه‌ای نیلی', swatchHex: '#4f46e5', softHex: '#eef2ff' },
  { id: 'crimson', label: 'زرشکی اناری', swatchHex: '#e11d48', softHex: '#fff1f2' },
  { id: 'amber', label: 'کهربایی گرم', swatchHex: '#d97706', softHex: '#fffbeb' },
];

export function applyThemeToDocument(settings: AppSettings): void {
  const root = document.documentElement;
  root.setAttribute('data-accent', settings.colorTheme || 'blue');
  root.setAttribute('data-density', settings.compactMode ? 'compact' : 'comfortable');

  if (settings.appearanceMode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute(
      'content',
      settings.appearanceMode === 'dark' ? '#020617' : '#0f172a'
    );
  }
}
