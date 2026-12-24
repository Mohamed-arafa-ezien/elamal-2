import React from 'react';
import { LogOut, Moon, Sun, Sprout } from 'lucide-react';

export default function Header({
  settings,
  isDarkMode,
  setIsDarkMode,
  currentUser,
  onLogout,
}) {
  return (
    <header className={`sticky top-0 z-30 print:hidden text-white shadow-soft ${isDarkMode ? 'bg-indigo-900' : 'bg-gradient-to-l from-indigo-800 via-indigo-700 to-indigo-600'}`}>
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {settings.logo ? (
            <img src={settings.logo} alt="شعار الحضانة" className="w-11 h-11 sm:w-12 sm:h-12 object-contain bg-white rounded-2xl p-1 shrink-0" />
          ) : (
            <div className="w-11 h-11 sm:w-12 sm:h-12 bg-amber-400 rounded-2xl flex items-center justify-center text-indigo-900 shrink-0">
              <Sprout size={26} />
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-sm sm:text-lg font-extrabold truncate">{settings.name}</h1>
            <p className="text-[11px] sm:text-xs text-indigo-100 truncate">{settings.subTitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex flex-col items-end leading-tight">
            <span className="text-sm font-bold">{currentUser?.name}</span>
            <span className="text-[11px] text-indigo-100">{currentUser?.roleLabel}</span>
          </div>
          <span className="sm:hidden text-xs font-bold bg-white/15 px-2.5 py-1.5 rounded-full max-w-[110px] truncate">
            {currentUser?.name}
          </span>
          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            aria-label={isDarkMode ? 'الوضع النهاري' : 'الوضع الليلي'}
            className="w-11 h-11 flex items-center justify-center rounded-full bg-white/15 hover:bg-white/25 transition"
          >
            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <button
            onClick={onLogout}
            className="h-11 px-3 sm:px-4 flex items-center gap-1.5 rounded-full bg-white text-indigo-800 text-sm font-extrabold hover:bg-amber-300 transition"
          >
            <LogOut size={18} />
            <span className="hidden sm:inline">خروج</span>
          </button>
        </div>
      </div>
    </header>
  );
}
