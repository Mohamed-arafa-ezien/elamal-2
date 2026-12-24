import React from 'react';
import { Sprout, Loader2 } from 'lucide-react';
import { MIN_PASSWORD_LENGTH } from '../lib/passwords.js';

export default function LoginScreen({
  settings,
  isFirstRun,
  firebaseMode = false,
  authLoading = false,
  authError = '',
  setupName,
  setSetupName,
  usernameInput,
  setUsernameInput,
  passwordInput,
  setPasswordInput,
  handleLogin,
  handleCreateAdmin,
  handleForgotPassword,
}) {
  const identityLabel = firebaseMode ? 'البريد الإلكتروني' : 'اسم المستخدم';
  const identityType = firebaseMode ? 'email' : 'text';
  const identityAutoComplete = firebaseMode ? 'email' : 'username';
  const inputClass = 'w-full px-4 py-3 border border-slate-200 rounded-2xl text-sm bg-cream/60 placeholder:text-slate-400';
  const labelClass = 'block text-xs font-extrabold text-slate-600 mb-1.5';

  return (
    <div dir="rtl" className="min-h-screen bg-gradient-to-b from-indigo-800 via-indigo-700 to-indigo-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white p-6 sm:p-8 rounded-[2rem] shadow-lift border border-indigo-100">
          <div className="flex justify-center mb-4">
            {settings.logo ? (
              <img src={settings.logo} alt="شعار الحضانة" className="w-24 h-24 sm:w-28 sm:h-28 object-contain" />
            ) : (
              <div className="w-20 h-20 bg-amber-400 rounded-[1.6rem] flex items-center justify-center text-indigo-900 shadow-soft">
                <Sprout size={44} />
              </div>
            )}
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-indigo-900 text-center mb-1">{settings.name}</h1>
          <p className="text-indigo-600 text-xs sm:text-sm font-semibold text-center mb-6">{settings.subTitle}</p>

          {authError && (
            <p className="text-sm font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-2xl px-4 py-3 mb-4 text-center">{authError}</p>
          )}

          {authLoading ? (
            <div className="flex flex-col items-center gap-3 py-8 text-indigo-700">
              <Loader2 size={36} className="animate-spin" />
              <p className="text-sm font-bold">جاري التحميل...</p>
            </div>
          ) : isFirstRun ? (
            <form onSubmit={handleCreateAdmin} className="space-y-4">
              <p className="text-sm text-slate-600 text-center leading-relaxed">أهلاً بيك! دي أول مرة تشغّل النظام، أنشئ حساب مدير النظام بتاعك.</p>
              <div>
                <label className={labelClass}>الاسم الكامل</label>
                <input type="text" value={setupName} onChange={(e) => setSetupName(e.target.value)} className={inputClass} autoComplete="name" required />
              </div>
              <div>
                <label className={labelClass}>{identityLabel}</label>
                <input type={identityType} value={usernameInput} onChange={(e) => setUsernameInput(e.target.value)} className={inputClass} autoComplete={identityAutoComplete} required />
              </div>
              <div>
                <label className={labelClass}>كلمة المرور (8 حروف على الأقل)</label>
                <input type="password" value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} className={inputClass} autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} required />
              </div>
              <button type="submit" className="w-full min-h-[52px] bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white font-extrabold py-3 rounded-2xl transition shadow-soft text-base">
                إنشاء حساب المدير والدخول
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className={labelClass}>{identityLabel}</label>
                <input type={identityType} value={usernameInput} onChange={(e) => setUsernameInput(e.target.value)} className={inputClass} autoComplete={identityAutoComplete} required />
              </div>
              <div>
                <label className={labelClass}>كلمة المرور</label>
                <input type="password" value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} className={inputClass} autoComplete="current-password" required />
              </div>
              <button type="submit" className="w-full min-h-[52px] bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white font-extrabold py-3 rounded-2xl transition shadow-soft text-base">
                تسجيل الدخول
              </button>
              {firebaseMode && handleForgotPassword && (
                <button type="button" onClick={handleForgotPassword} className="w-full min-h-[44px] text-sm font-bold text-indigo-700 hover:underline">
                  نسيت كلمة المرور؟ ابعت لي رابط إعادة تعيين على البريد
                </button>
              )}
            </form>
          )}
        </div>
        <p className="text-center text-indigo-100/80 text-xs mt-4">بياناتك محفوظة بأمان ومتزامنة على كل أجهزتك</p>
      </div>
    </div>
  );
}
