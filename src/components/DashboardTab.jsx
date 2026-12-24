import React from 'react';

export default function DashboardTab({
  isDarkMode, isMounted, currentUser, hasPermission, handleExportData, handleImportData, children, classrooms, presentCount, totalReceivableBalance, setActiveTab, overdueChildren, overdueTotal, totalPaidRevenue, totalExpenses, netIncome, revenueHeight, expenseHeight, netHeight, attendancePercentage, absentCount,
}) {
  return (
    <div className="space-y-6 print:hidden">
      <div className={`bg-gradient-to-l from-indigo-600 to-indigo-800 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 transform transition-all duration-700 ${isMounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
        <div><h2 className="text-xl sm:text-2xl font-extrabold mb-2">مرحباً بك أ. {currentUser?.name} ✨</h2><p className="text-indigo-200 text-xs sm:text-sm">نظامك الإداري والمالي جاهز لمتابعة كل التفاصيل.</p></div>
        {hasPermission('backupData') && (
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <button onClick={handleExportData} className="bg-emerald-500 hover:bg-emerald-400 text-white px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow-lg transition transform hover:scale-105 w-full sm:w-auto">💾 حفظ نسخة JSON</button>
            <label className="bg-amber-500 hover:bg-amber-400 text-white px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow-lg transition transform hover:scale-105 cursor-pointer w-full sm:w-auto">📂 استرجاع<input type="file" accept=".json" onChange={handleImportData} className="hidden" /></label>
          </div>
        )}
      </div>


      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'إجمالي الأطفال', value: children.length, icon: '👶', tab: 'children', permission: 'viewChildren' },
          { label: 'الفصول الدراسية', value: classrooms.length, icon: '🏫', tab: 'classrooms', permission: 'manageClassrooms' },
          { label: 'حاضر النهاردة', value: presentCount, icon: '✅', tab: 'attendance', permission: 'manageAttendance' },
          { label: 'متبقي تحصيله', value: `${totalReceivableBalance} ج.م`, icon: '⏳', tab: 'fees', permission: 'viewFees' },
        ].filter((stat) => hasPermission(stat.permission)).map((stat) => (
          <button key={stat.label} onClick={() => setActiveTab(stat.tab)} className={`text-right p-4 sm:p-5 rounded-3xl border shadow-soft transition active:scale-[0.98] hover:shadow-lift ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-indigo-100'}`}>
            <span className="text-2xl">{stat.icon}</span>
            <span className="block text-xl sm:text-2xl font-black text-indigo-800 mt-1">{stat.value}</span>
            <span className="block text-xs font-bold text-slate-500 mt-0.5">{stat.label}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 print:hidden">
        {hasPermission('manageAttendance') && <button onClick={() => setActiveTab('attendance')} className="min-h-[48px] px-5 rounded-full bg-indigo-600 text-white text-sm font-extrabold shadow-soft hover:bg-indigo-700 transition">📋 تسجيل حضور النهاردة</button>}
        {hasPermission('viewChildren') && <button onClick={() => setActiveTab('children')} className="min-h-[48px] px-5 rounded-full bg-amber-400 text-indigo-900 text-sm font-extrabold shadow-soft hover:bg-amber-300 transition">👶 الأطفال</button>}
        {hasPermission('viewFees') && <button onClick={() => setActiveTab('fees')} className="min-h-[48px] px-5 rounded-full bg-white border border-indigo-200 text-indigo-800 text-sm font-extrabold shadow-soft hover:bg-indigo-50 transition">💳 تحصيل الرسوم</button>}
        {hasPermission('manageActivities') && <button onClick={() => setActiveTab('activities')} className="min-h-[48px] px-5 rounded-full bg-white border border-indigo-200 text-indigo-800 text-sm font-extrabold shadow-soft hover:bg-indigo-50 transition">📅 أنشطة اليوم</button>}
      </div>

      {hasPermission('viewFees') && overdueChildren.length > 0 && (
        <button onClick={() => setActiveTab('fees')} className="w-full text-right p-4 sm:p-6 rounded-3xl border-2 shadow-soft transition active:scale-[0.99] hover:shadow-lift bg-amber-50 border-amber-200">
          <span className="flex items-center justify-between gap-3">
            <span className="font-extrabold text-amber-800">⚠️ رسوم متأخرة: {overdueChildren.length} طفل عليهم متبقي</span>
            <span className="font-black text-amber-600 whitespace-nowrap">{overdueTotal} ج.م</span>
          </span>
          <span className="block text-xs sm:text-sm font-bold text-amber-700 mt-2 leading-6">
            {overdueChildren.slice(0, 5).map((entry) => `${entry.child.name} (${entry.remaining} ج.م)`).join(' • ')}
            {overdueChildren.length > 5 ? ` • و${overdueChildren.length - 5} كمان...` : ''}
          </span>
          <span className="block text-[11px] font-bold text-amber-500 mt-1">دوس هنا لفتح صفحة الرسوم والتحصيل</span>
        </button>
      )}

      {(hasPermission('viewAccounting') || hasPermission('viewFees')) ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            <div className={`p-4 sm:p-6 rounded-2xl border shadow-sm hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} ${isMounted ? 'animate-slide-up opacity-0' : 'opacity-0'}`} style={{ animationDelay: '0.1s' }}>
              <div className="flex justify-between items-center mb-2"><span className="text-sm font-bold">إجمالي الإيرادات</span><span className="text-2xl">💰</span></div>
              <h3 className="text-2xl sm:text-3xl font-black text-emerald-500">{totalPaidRevenue} <span className="text-sm font-bold text-slate-400">ج.م</span></h3>
            </div>
            <div className={`p-4 sm:p-6 rounded-2xl border shadow-sm hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} ${isMounted ? 'animate-slide-up opacity-0' : 'opacity-0'}`} style={{ animationDelay: '0.2s' }}>
              <div className="flex justify-between items-center mb-2"><span className="text-sm font-bold">إجمالي المصروفات</span><span className="text-2xl">📉</span></div>
              <h3 className="text-2xl sm:text-3xl font-black text-rose-500">{totalExpenses} <span className="text-sm font-bold text-slate-400">ج.م</span></h3>
            </div>
            <div className={`p-4 sm:p-6 rounded-2xl border shadow-sm hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} ${isMounted ? 'animate-slide-up opacity-0' : 'opacity-0'}`} style={{ animationDelay: '0.3s' }}>
              <div className="flex justify-between items-center mb-2"><span className="text-sm font-bold">صافي الربح</span><span className="text-2xl">📈</span></div>
              <h3 className={`text-2xl sm:text-3xl font-black ${netIncome >= 0 ? 'text-indigo-500' : 'text-rose-500'}`}>{netIncome} <span className="text-sm font-bold text-slate-400">ج.م</span></h3>
            </div>
            <div className={`p-4 sm:p-6 rounded-2xl border shadow-sm hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} ${isMounted ? 'animate-slide-up opacity-0' : 'opacity-0'}`} style={{ animationDelay: '0.4s' }}>
              <div className="flex justify-between items-center mb-2"><span className="text-sm font-bold">الذمم المتبقية</span><span className="text-2xl">⏳</span></div>
              <h3 className="text-2xl sm:text-3xl font-black text-amber-500">{totalReceivableBalance} <span className="text-sm font-bold text-slate-400">ج.م</span></h3>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 mt-6 sm:mt-8">
            <div className={`lg:col-span-2 p-4 sm:p-6 rounded-3xl border shadow-sm ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} ${isMounted ? 'animate-slide-up opacity-0' : 'opacity-0'}`} style={{ animationDelay: '0.5s' }}>
              <h3 className="font-bold mb-6 flex items-center gap-2"><span className="w-2 h-6 bg-indigo-500 rounded-full inline-block"></span>التحليل المالي</h3>
              <div className="h-48 sm:h-64 flex items-end justify-around gap-4 pb-4 border-b border-slate-300">
                <div className="flex flex-col items-center w-1/4 group">
                  <span className="text-xs sm:text-sm font-bold text-emerald-500 mb-2 opacity-0 group-hover:opacity-100 transition-opacity">{totalPaidRevenue}</span>
                  <div className="w-full bg-slate-300 rounded-t-xl relative h-32 sm:h-48 flex items-end">
                    <div className={`w-full bg-emerald-500 rounded-t-xl transition-all duration-1000 ease-out ${isMounted ? 'animate-bar' : ''}`} style={{ '--target-height': `${revenueHeight}%` }}></div>
                  </div>
                  <span className="text-[10px] sm:text-xs font-bold text-slate-500 mt-2">الإيرادات</span>
                </div>
                <div className="flex flex-col items-center w-1/4 group">
                  <span className="text-xs sm:text-sm font-bold text-rose-500 mb-2 opacity-0 group-hover:opacity-100 transition-opacity">{totalExpenses}</span>
                  <div className="w-full bg-slate-300 rounded-t-xl relative h-32 sm:h-48 flex items-end">
                    <div className={`w-full bg-rose-500 rounded-t-xl transition-all duration-1000 ease-out ${isMounted ? 'animate-bar' : ''}`} style={{ '--target-height': `${expenseHeight}%` }}></div>
                  </div>
                  <span className="text-[10px] sm:text-xs font-bold text-slate-500 mt-2">المصروفات</span>
                </div>
                <div className="flex flex-col items-center w-1/4 group">
                  <span className="text-xs sm:text-sm font-bold text-indigo-500 mb-2 opacity-0 group-hover:opacity-100 transition-opacity">{netIncome}</span>
                  <div className="w-full bg-slate-300 rounded-t-xl relative h-32 sm:h-48 flex items-end">
                    <div className={`w-full ${netIncome >= 0 ? 'bg-indigo-500' : 'bg-rose-500'} rounded-t-xl transition-all duration-1000 ease-out ${isMounted ? 'animate-bar' : ''}`} style={{ '--target-height': `${netHeight}%` }}></div>
                  </div>
                  <span className="text-[10px] sm:text-xs font-bold text-slate-500 mt-2">صافي الربح</span>
                </div>
              </div>
            </div>

            <div className={`p-4 sm:p-6 rounded-3xl border shadow-sm flex flex-col justify-center ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} ${isMounted ? 'animate-slide-up opacity-0' : 'opacity-0'}`} style={{ animationDelay: '0.6s' }}>
               <h3 className="font-bold mb-6 flex items-center gap-2"><span className="w-2 h-6 bg-emerald-500 rounded-full inline-block"></span>نسبة الحضور اليوم</h3>
              <div className="relative w-32 h-32 sm:w-40 sm:h-40 mx-auto rounded-full flex items-center justify-center bg-slate-300" style={{ background: `conic-gradient(#10b981 ${attendancePercentage * 3.6}deg, #cbd5e1 0deg)` }}>
                <div className={`w-24 h-24 sm:w-32 sm:h-32 rounded-full flex flex-col items-center justify-center shadow-inner ${isDarkMode ? 'bg-slate-800' : 'bg-white'}`}>
                  <span className="text-2xl sm:text-3xl font-black text-emerald-500">{attendancePercentage}%</span>
                  <span className="text-[10px] sm:text-xs font-bold text-slate-400 mt-1">حضور</span>
                </div>
              </div>
              <div className="flex justify-around mt-8 text-sm">
                <div className="text-center"><span className="block text-emerald-500 font-bold text-base sm:text-lg">{presentCount}</span><span className="text-slate-500 text-[10px] sm:text-xs">حاضر</span></div>
                <div className="text-center"><span className="block text-rose-500 font-bold text-base sm:text-lg">{absentCount}</span><span className="text-slate-500 text-[10px] sm:text-xs">غائب</span></div>
                <div className="text-center"><span className="block text-indigo-500 font-bold text-base sm:text-lg">{children.length}</span><span className="text-slate-500 text-[10px] sm:text-xs">إجمالي</span></div>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className={`p-10 rounded-3xl border shadow-sm flex flex-col items-center justify-center text-center space-y-4 py-20 mt-6 ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} ${isMounted ? 'animate-slide-up opacity-0' : 'opacity-0'}`}>
          <span className="text-6xl animate-bounce">🌸</span>
          <h3 className="text-2xl font-bold">أهلاً بك أ/ {currentUser?.name}</h3>
          <p className="text-slate-500 max-w-md">استخدم القائمة الجانبية للوصول إلى الصفحات المسموح لك بها. نتمنى لك يوماً سعيداً!</p>
        </div>
      )}
    </div>
  );
}
