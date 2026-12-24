import React from 'react';

export default function Header({
  settings,
  isDarkMode,
  setIsDarkMode,
  isMobileMenuOpen,
  setIsMobileMenuOpen,
  currentUser,
  onLogout,
}) {
  return (
  <header className={`px-4 sm:px-6 py-3 sm:py-4 flex flex-col sm:flex-row justify-between items-center shadow-md print:hidden ${isDarkMode ? 'bg-indigo-900' : 'bg-indigo-700'} text-white gap-3 sm:gap-0`}>
    <div className="flex items-center justify-between w-full sm:w-auto">
      <div className="flex items-center gap-3">
        {settings.logo ? (
          <img src={settings.logo} alt="Logo" className="w-10 h-10 sm:w-12 sm:h-12 object-contain bg-white rounded-full p-1" />
        ) : (
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white rounded-full flex items-center justify-center text-xs text-indigo-700 font-bold">لوجو</div>
        )}
        <div>
          <h1 className="text-sm sm:text-lg font-bold">{settings.name}</h1>
          <p className="text-[10px] sm:text-xs text-indigo-200">{settings.subTitle}</p>
        </div>
      </div>
      <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="sm:hidden text-2xl focus:outline-none">☰</button>
    </div>
  
    <div className={`flex-col sm:flex-row items-center gap-3 sm:gap-4 w-full sm:w-auto mt-3 sm:mt-0 ${isMobileMenuOpen ? 'flex' : 'hidden sm:flex'}`}>
      <button onClick={() => setIsDarkMode(!isDarkMode)} className="bg-indigo-800 hover:bg-indigo-900 px-4 py-2 rounded-xl text-sm font-bold shadow-md transition transform hover:scale-105 w-full sm:w-auto">{isDarkMode ? '☀️ وضع نهاري' : '🌙 وضع ليلي'}</button>
      <div className="flex items-center gap-2 w-full sm:w-auto justify-center">
        <span className="text-sm font-bold">{currentUser?.name}</span>
        <span className="text-xs bg-indigo-800 px-2 py-1 rounded-lg">{currentUser?.roleLabel}</span>
      </div>
      <button onClick={onLogout} className="bg-indigo-800 hover:bg-indigo-900 px-3 py-1.5 rounded-xl text-xs transition w-full sm:w-auto">خروج 🚪</button>
    </div>
  </header>
  );
}
