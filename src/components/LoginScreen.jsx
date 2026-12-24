import React from 'react';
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
  return (
  <div dir="rtl" className="min-h-screen bg-indigo-900 flex items-center justify-center p-4">
    <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-2xl max-w-md w-full border border-indigo-100 transform transition-all duration-500 scale-100 sm:hover:scale-105">

      <div className="flex justify-center mb-4">
        {settings.logo ? (
          <img src={settings.logo} alt="Logo" className="w-24 h-24 sm:w-32 sm:h-32 object-contain" />
        ) : (
          <div className="w-24 h-24 sm:w-32 sm:h-32 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-400 font-bold">لا يوجد لوجو</div>
        )}
      </div>

      <h1 className="text-xl sm:text-2xl font-bold text-indigo-900 text-center mb-1">{settings.name}</h1>
      <p className="text-indigo-500 text-xs text-center mb-6">{settings.subTitle}</p>
      {authError && <p className="text-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-4 py-2.5 mb-4 text-center">{authError}</p>}
      {authLoading ? (
        <p className="text-sm text-slate-600 text-center py-6">جاري التحميل...</p>
      ) : isFirstRun ? (
        <form onSubmit={handleCreateAdmin} className="space-y-4">
          <p className="text-sm text-slate-600 text-center">أهلاً بيك! دي أول مرة تشغّل النظام، أنشئ حساب مدير النظام بتاعك.</p>
          <div><label className="block text-xs font-semibold mb-1">الاسم الكامل</label><input type="text" value={setupName} onChange={(e) => setSetupName(e.target.value)} className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm" autoComplete="name" required /></div>
          <div><label className="block text-xs font-semibold mb-1">{identityLabel}</label><input type={identityType} value={usernameInput} onChange={(e) => setUsernameInput(e.target.value)} className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm" autoComplete={identityAutoComplete} required /></div>
          <div><label className="block text-xs font-semibold mb-1">كلمة المرور (8 حروف على الأقل)</label><input type="password" value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm" autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} required /></div>
          <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 rounded-xl transition shadow-lg text-sm transform hover:-translate-y-1">إنشاء حساب المدير والدخول</button>
        </form>
      ) : (
        <form onSubmit={handleLogin} className="space-y-4">
          <div><label className="block text-xs font-semibold mb-1">{identityLabel}</label><input type={identityType} value={usernameInput} onChange={(e) => setUsernameInput(e.target.value)} className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm" autoComplete={identityAutoComplete} required /></div>
          <div><label className="block text-xs font-semibold mb-1">كلمة المرور</label><input type="password" value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm" autoComplete="current-password" required /></div>
          <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 rounded-xl transition shadow-lg text-sm transform hover:-translate-y-1">تسجيل الدخول</button>
          {firebaseMode && handleForgotPassword && (
            <button type="button" onClick={handleForgotPassword} className="w-full text-xs text-indigo-600 hover:underline">نسيت كلمة المرور؟ ابعت لي رابط إعادة تعيين على البريد</button>
          )}
        </form>
      )}
    </div>
  </div>
  );
}
