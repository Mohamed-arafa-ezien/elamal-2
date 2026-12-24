import React from 'react';

export default function Sidebar({
  isMobileMenuOpen,
  setIsMobileMenuOpen,
  isDarkMode,
  activeTab,
  setActiveTab,
  hasPermission,
}) {
  return (
  <aside className={`w-full md:w-64 rounded-3xl p-4 border shadow-sm h-fit md:h-screen md:sticky md:top-6 print:hidden ${isMobileMenuOpen ? 'block' : 'hidden md:block'} ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
    <nav className="space-y-1 flex flex-col">
      {hasPermission('viewDashboard') && <button onClick={() => {setActiveTab('dashboard'); setIsMobileMenuOpen(false);}} className={`w-full text-right px-4 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl text-sm font-semibold transition ${activeTab === 'dashboard' ? 'bg-indigo-50 text-indigo-600 shadow-sm' : 'hover:bg-slate-100 text-slate-500'}`}>📊 لوحة التحكم</button>}
      {hasPermission('viewChildren') && <button onClick={() => {setActiveTab('children'); setIsMobileMenuOpen(false);}} className={`w-full text-right px-4 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl text-sm font-semibold transition ${activeTab === 'children' ? 'bg-indigo-50 text-indigo-600 shadow-sm' : 'hover:bg-slate-100 text-slate-500'}`}>👶 الأطفال والطلاب</button>}
      {hasPermission('manageClassrooms') && <button onClick={() => {setActiveTab('classrooms'); setIsMobileMenuOpen(false);}} className={`w-full text-right px-4 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl text-sm font-semibold transition ${activeTab === 'classrooms' ? 'bg-indigo-50 text-indigo-600 shadow-sm' : 'hover:bg-slate-100 text-slate-500'}`}>🏫 الفصول الدراسية</button>}
      {hasPermission('manageAttendance') && <button onClick={() => {setActiveTab('attendance'); setIsMobileMenuOpen(false);}} className={`w-full text-right px-4 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl text-sm font-semibold transition ${activeTab === 'attendance' ? 'bg-indigo-50 text-indigo-600 shadow-sm' : 'hover:bg-slate-100 text-slate-500'}`}>📋 سجل الحضور</button>}
      {hasPermission('viewFees') && <button onClick={() => {setActiveTab('fees'); setIsMobileMenuOpen(false);}} className={`w-full text-right px-4 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl text-sm font-semibold transition ${activeTab === 'fees' ? 'bg-indigo-50 text-indigo-600 shadow-sm' : 'hover:bg-slate-100 text-slate-500'}`}>💳 الرسوم والتحصيل</button>}
      {hasPermission('viewAccounting') && <button onClick={() => {setActiveTab('accounting'); setIsMobileMenuOpen(false);}} className={`w-full text-right px-4 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl text-sm font-semibold transition ${activeTab === 'accounting' ? 'bg-indigo-50 text-indigo-600 shadow-sm' : 'hover:bg-slate-100 text-slate-500'}`}>📈 الإيرادات والمصروفات</button>}
      {hasPermission('viewReports') && <button onClick={() => {setActiveTab('reports'); setIsMobileMenuOpen(false);}} className={`w-full text-right px-4 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl text-sm font-semibold transition ${activeTab === 'reports' ? 'bg-indigo-50 text-indigo-600 shadow-sm' : 'hover:bg-slate-100 text-slate-500'}`}>📄 التقارير الشاملة</button>}
      {hasPermission('manageActivities') && <button onClick={() => {setActiveTab('activities'); setIsMobileMenuOpen(false);}} className={`w-full text-right px-4 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl text-sm font-semibold transition ${activeTab === 'activities' ? 'bg-indigo-50 text-indigo-600 shadow-sm' : 'hover:bg-slate-100 text-slate-500'}`}>📅 الأنشطة اليومية</button>}
      {hasPermission('manageVideos') && <button onClick={() => {setActiveTab('videos'); setIsMobileMenuOpen(false);}} className={`w-full text-right px-4 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl text-sm font-semibold transition ${activeTab === 'videos' ? 'bg-indigo-50 text-indigo-600 shadow-sm' : 'hover:bg-slate-100 text-slate-500'}`}>🎥 الفيديوهات التعليمية</button>}
      {hasPermission('manageUsers') && <button onClick={() => {setActiveTab('permissions'); setIsMobileMenuOpen(false);}} className={`w-full text-right px-4 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl text-sm font-semibold transition ${activeTab === 'permissions' ? 'bg-indigo-50 text-indigo-600 shadow-sm' : 'hover:bg-slate-100 text-slate-500'}`}>🔐 إدارة الصلاحيات والمستخدمين</button>}
      {hasPermission('manageSettings') && <button onClick={() => {setActiveTab('settings'); setIsMobileMenuOpen(false);}} className={`w-full text-right px-4 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl text-sm font-semibold transition ${activeTab === 'settings' ? 'bg-indigo-50 text-indigo-600 shadow-sm' : 'hover:bg-slate-100 text-slate-500'}`}>⚙️ إعدادات المؤسسة</button>}
    </nav>
  </aside>
  );
}
