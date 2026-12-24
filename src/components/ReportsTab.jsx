import React from 'react';

export default function ReportsTab({
  isDarkMode, settings, reportFromDate, setReportFromDate, reportToDate, setReportToDate, reportChildId, setReportChildId, reportClassroom, setReportClassroom, children, childrenForFilter, filteredTotalRevenue, filteredTotalExpenses, filteredNetIncome, filteredLogs, reportMonth, setReportMonth, monthlyAttendanceRows,
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center print:hidden gap-4">
        <div><h2 className="text-xl font-bold">التقارير الشاملة</h2><p className="text-xs sm:text-sm text-slate-500 mt-1">فلتر بالفترة والفصل والطالب.</p></div>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <button onClick={() => { setReportFromDate(''); setReportToDate(''); setReportChildId('all'); setReportClassroom('all'); }} className="bg-slate-500 hover:bg-slate-600 text-white px-4 py-2.5 rounded-xl text-sm font-bold w-full sm:w-auto">🔄 إعادة تعيين</button>
          <button onClick={() => window.print()} className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-md w-full sm:w-auto">🖨️ طباعة / PDF</button>
        </div>
      </div>

      <div className={`p-4 rounded-2xl border shadow-sm print:hidden flex flex-col sm:flex-row flex-wrap gap-4 items-end ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
        <div className="flex flex-col gap-1 w-full sm:w-auto"><label className="text-xs font-bold">من تاريخ</label><input type="date" value={reportFromDate} onChange={(e) => setReportFromDate(e.target.value)} className={`px-3 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700' : 'border-slate-300'}`} /></div>
        <div className="flex flex-col gap-1 w-full sm:w-auto"><label className="text-xs font-bold">إلى تاريخ</label><input type="date" value={reportToDate} onChange={(e) => setReportToDate(e.target.value)} className={`px-3 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700' : 'border-slate-300'}`} /></div>
        <div className="flex flex-col gap-1 w-full sm:w-auto"><label className="text-xs font-bold">الفصل</label><select value={reportClassroom} onChange={(e) => { setReportClassroom(e.target.value); setReportChildId('all'); }} className={`px-3 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700' : 'border-slate-300'}`}><option value="all">كل الفصول</option>{[...new Set(children.map(c => c.classroom))].map((cls, idx) => (<option key={idx} value={cls}>{cls}</option>))}</select></div>
        <div className="flex flex-col gap-1 w-full sm:w-auto"><label className="text-xs font-bold">الطالب</label><select value={reportChildId} onChange={(e) => setReportChildId(e.target.value)} className={`px-3 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700' : 'border-slate-300'}`}><option value="all">كل الطلاب</option>{childrenForFilter.map(c => (<option key={c.id} value={c.id}>{c.name}</option>))}</select></div>
      </div>

      <div className="bg-white p-4 sm:p-8 rounded-3xl border shadow-sm print:border-0 print:shadow-none text-slate-900">
        <div className="text-center mb-8 border-b-2 border-slate-800 pb-4">
          <h1 className="text-xl sm:text-2xl font-bold">{settings.name}</h1>
          <div className="mt-2 text-xs sm:text-sm space-y-1">
            <p className="font-bold text-indigo-700">الفترة: {reportFromDate || reportToDate ? `من ${reportFromDate || 'البداية'} إلى ${reportToDate || 'الآن'}` : 'كل الفترات'}</p>
            {reportClassroom !== 'all' && <p className="font-bold text-indigo-700">الفصل: {reportClassroom}</p>}
            {reportChildId !== 'all' && <p className="font-bold text-indigo-700">الطالب: {children.find(c => String(c.id) === String(reportChildId))?.name}</p>}
          </div>
        </div>
        <div className="mb-10">
          <h2 className="text-base sm:text-lg font-bold bg-indigo-50 p-2 mb-4 print:bg-transparent print:border-b">1. التقرير المالي</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4 mb-4">
            <div className="border p-3 rounded-xl text-center print:bg-transparent"><span className="text-xs sm:text-sm font-bold">الإيرادات</span><span className="block text-lg sm:text-xl font-bold text-emerald-700">{filteredTotalRevenue}</span></div>
            <div className="border p-3 rounded-xl text-center print:bg-transparent"><span className="text-xs sm:text-sm font-bold">المصروفات</span><span className="block text-lg sm:text-xl font-bold text-rose-700">{filteredTotalExpenses}</span></div>
            <div className="border p-3 rounded-xl text-center print:bg-transparent"><span className="text-xs sm:text-sm font-bold">صافي الربح</span><span className="block text-lg sm:text-xl font-bold text-indigo-700">{filteredNetIncome}</span></div>
          </div>
        </div>
        <div>
          <h2 className="text-base sm:text-lg font-bold bg-indigo-50 p-2 mb-4 print:bg-transparent print:border-b">2. تقرير الحضور والغياب</h2>
          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full text-right border-collapse border border-slate-300 sm:min-w-[400px]">
              <thead><tr className="bg-slate-100 text-xs sm:text-sm"><th className="p-2 border">التاريخ</th><th className="p-2 border">الطفل</th><th className="p-2 border">الفصل</th><th className="p-2 border">الحالة</th></tr></thead>
              <tbody className="text-xs sm:text-sm">
                {filteredLogs.map(log => {
                  const childInfo = children.find(c => String(c.id) === String(log.childId));
                  return (<tr key={log.id}><td className="p-2 border">{log.date}</td><td className="p-2 border font-bold">{childInfo?.name}</td><td className="p-2 border">{childInfo?.classroom}</td><td className={`p-2 border font-bold ${log.status === 'present' ? 'text-emerald-600' : 'text-rose-600'}`}>{log.status === 'present' ? 'حاضر' : 'غائب'}</td></tr>);
                })}
                {filteredLogs.length === 0 && (<tr><td colSpan="4" className="p-4 text-center">لا توجد سجلات مطابقة.</td></tr>)}
              </tbody>
            </table>
          </div>
        </div>
        <div className="mt-10">
          <h2 className="text-base sm:text-lg font-bold bg-indigo-50 p-2 mb-4 print:bg-transparent print:border-b">3. تقرير الحضور الشهري - {reportMonth}</h2>
          <div className="flex flex-col sm:flex-row gap-3 items-end mb-4 print:hidden">
            <div className="flex flex-col gap-1 w-full sm:w-auto">
              <label className="text-xs font-bold">الشهر</label>
              <input type="month" value={reportMonth} onChange={(e) => setReportMonth(e.target.value)} className="min-h-[44px] px-3 py-2 border border-slate-300 rounded-xl text-sm w-full" />
            </div>
            <p className="text-xs text-slate-500 font-bold pb-2">بيتحسب من سجل الحضور، وبيتفلتر بالفصل المختار فوق لو اخترت فصل معين.</p>
          </div>
          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full text-right border-collapse border border-slate-300 sm:min-w-[480px]">
              <thead><tr className="bg-slate-100 text-xs sm:text-sm"><th className="p-2 border">الطفل</th><th className="p-2 border">الفصل</th><th className="p-2 border">أيام الحضور</th><th className="p-2 border">أيام الغياب</th><th className="p-2 border">نسبة الحضور</th></tr></thead>
              <tbody className="text-xs sm:text-sm">
                {monthlyAttendanceRows.map((row) => (
                  <tr key={row.child.id}>
                    <td className="p-2 border font-bold">{row.child.name}</td>
                    <td className="p-2 border">{row.child.classroom || '-'}</td>
                    <td className="p-2 border font-bold text-emerald-600">{row.present}</td>
                    <td className="p-2 border font-bold text-rose-600">{row.absent}</td>
                    <td className="p-2 border font-bold">{row.percentage === null ? 'لا توجد سجلات' : `${row.percentage}%`}</td>
                  </tr>
                ))}
                {monthlyAttendanceRows.length === 0 && (<tr><td colSpan="5" className="p-4 text-center">لا يوجد أطفال مطابقين للفلتر.</td></tr>)}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
