import React, { useState } from 'react';
import {
  Lock,
  User,
  Loader2,
  LogIn,
  Mail,
  KeyRound,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { forgotPasswordHost, resetPasswordHost } from '../utils/hostSync';

interface HostLoginScreenProps {
  brandName: string;
  subtitle: string;
  hostApiUrl: string;
  onLogin: (username: string, password: string) => Promise<{ ok: boolean; message: string }>;
  onResetSuccess: (token: string, username: string, message: string) => void;
}

type AuthScreenMode = 'login' | 'forgot_request' | 'forgot_verify';

export const HostLoginScreen: React.FC<HostLoginScreenProps> = ({
  brandName,
  subtitle,
  hostApiUrl,
  onLogin,
  onResetSuccess,
}) => {
  const [mode, setMode] = useState<AuthScreenMode>('login');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');

  // Email Recovery State
  const [identifier, setIdentifier] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    try {
      const result = await onLogin(username.trim(), password);
      if (!result.ok) {
        setErrorMsg(result.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSendRecoveryEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    const target = identifier.trim();
    if (!target) {
      setErrorMsg('لطفاً ایمیل یا نام کاربری مدیر را وارد کنید.');
      return;
    }
    setLoading(true);
    try {
      const res = await forgotPasswordHost(hostApiUrl, target);
      if (res.ok) {
        setInfoMsg(res.message);
        setMode('forgot_verify');
      } else {
        setErrorMsg(res.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!recoveryCode.trim()) {
      setErrorMsg('کد ۶ رقمی ارسال‌شده به ایمیل را وارد کنید.');
      return;
    }
    if (newPassword.length < 4) {
      setErrorMsg('رمز عبور جدید باید حداقل ۴ کاراکتر باشد.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setErrorMsg('رمز عبور جدید و تکرار آن یکسان نیستند.');
      return;
    }
    setLoading(true);
    try {
      const res = await resetPasswordHost(
        hostApiUrl,
        identifier.trim(),
        recoveryCode.trim(),
        newPassword
      );
      if (res.ok && res.token) {
        onResetSuccess(res.token, res.username || 'admin', res.message);
      } else {
        setErrorMsg(res.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4 pt-safe pb-safe"
      dir="rtl"
    >
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-7 space-y-6">
        <div className="space-y-1">
          <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">{brandName}</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {mode === 'login'
              ? subtitle
              : mode === 'forgot_request'
              ? 'بازیابی رمز عبور از طریق ایمیل ثبت‌شده مدیر'
              : 'کد تایید ایمیل‌شده و رمز عبور جدید را وارد کنید'}
          </p>
        </div>

        {mode === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                نام کاربری
              </label>
              <div className="relative">
                <User
                  size={15}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  required
                  autoFocus
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full min-h-[44px] pl-3 pr-9 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                رمز عبور
              </label>
              <div className="relative">
                <Lock
                  size={15}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="رمز عبور خود را وارد کنید"
                  className="w-full min-h-[44px] pl-3 pr-9 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-xs"
                />
              </div>
            </div>

            {infoMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 text-xs">
                {infoMsg}
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />}
              <span>ورود به سامانه</span>
            </button>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setInfoMsg('');
                  setIdentifier(username.trim());
                  setMode('forgot_request');
                }}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-medium inline-flex items-center gap-1.5 cursor-pointer py-1"
              >
                <Mail size={14} />
                <span>فراموشی رمز عبور؟ ارسال کد به ایمیل</span>
              </button>
            </div>
          </form>
        )}

        {mode === 'forgot_request' && (
          <form onSubmit={handleSendRecoveryEmail} className="space-y-4 text-xs">
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                ایمیل یا نام کاربری مدیر
              </label>
              <div className="relative">
                <Mail
                  size={15}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  dir="ltr"
                  required
                  autoFocus
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="admin@zaiem-co.ir"
                  className="w-full min-h-[44px] pl-3 pr-9 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-left text-slate-900 dark:text-slate-100 text-xs"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Mail size={16} />}
              <span>ارسال کد بازیابی به ایمیل</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setErrorMsg('');
                setMode('login');
              }}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowRight size={14} />
              <span>بازگشت به صفحه ورود</span>
            </button>
          </form>
        )}

        {mode === 'forgot_verify' && (
          <form onSubmit={handleVerifyAndReset} className="space-y-4 text-xs">
            {infoMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 text-xs">
                {infoMsg}
              </div>
            )}

            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                کد ۶ رقمی ارسال‌شده به ایمیل
              </label>
              <div className="relative">
                <KeyRound
                  size={15}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  autoFocus
                  value={recoveryCode}
                  onChange={(e) => setRecoveryCode(e.target.value)}
                  placeholder="123456"
                  className="w-full min-h-[44px] pl-3 pr-9 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-center tracking-widest text-slate-900 dark:text-slate-100 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                رمز عبور جدید
              </label>
              <input
                type="password"
                required
                minLength={4}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="حداقل ۴ کاراکتر"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-xs"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                تکرار رمز عبور جدید
              </label>
              <input
                type="password"
                required
                minLength={4}
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="تکرار رمز عبور"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-xs"
              />
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <CheckCircle2 size={16} />
              )}
              <span>ثبت رمز جدید و ورود</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setErrorMsg('');
                setMode('login');
              }}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowRight size={14} />
              <span>بازگشت به صفحه ورود</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
