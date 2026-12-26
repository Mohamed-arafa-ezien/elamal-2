import React from 'react';

export default function ReportsTab({
  isDarkMode, settings, reportFromDate, setReportFromDate, reportToDate, setReportToDate, reportChildId, setReportChildId, reportClassroom, setReportClassroom, children, childrenForFilter, filteredTotalRevenue, filteredTotalExpenses, filteredNetIncome, filteredLogs, reportMonth, setReportMonth, monthlyAttendanceRows, attendanceIndicatorsData, attendanceGridData,
}) {
  const printReport = () => {
    const node = document.getElementById('comprehensive-report');
    if (!node) { window.print(); return; }
    const printWindow = window.open('', '_blank');
    if (!printWindow) { window.print(); return; }
    printWindow.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>التقارير الشاملة</title>
      <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet">
      <style>
        @page { size: A4 landscape; margin: 10mm; }
        * { box-sizing: border-box; }
        body { font-family: 'Cairo', system-ui, sans-serif; color: #0f172a; margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        h1 { font-size: 20px; text-align: center; }
        h2 { font-size: 15px; background: #e9f5f1; padding: 6px 8px; margin: 18px 0 8px; }
        h3 { font-size: 13px; margin: 12px 0 6px; }
        table { width: 100%; border-collapse: collapse; font-size: 10px; }
        th, td { border: 1px solid #cbd5e1; padding: 4px; text-align: right; }
        th { background: #f1f5f9; }
        .print\\:hidden { display: none !important; }
        [class*="overflow-x-auto"] { overflow: visible !important; }
        [class*="sticky"] { position: static !important; }
        [class*="grid"] { display: grid; gap: 8px; }
        [class*="grid-cols-2"] { grid-template-columns: repeat(2, 1fr); }
        [class*="grid-cols-4"] { grid-template-columns: repeat(4, 1fr); }
        [class*="sm:grid-cols-3"] { grid-template-columns: repeat(3, 1fr); }
        [class*="sm:grid-cols-2"] { grid-template-columns: repeat(2, 1fr); }
        [class*="border"] { border: 1px solid #cbd5e1; }
        [class*="rounded"] { border-radius: 8px; }
        [class*="text-center"] { text-align: center; }
        [class*="font-bold"] { font-weight: 700; }
        [class*="text-emerald-600"], [class*="text-emerald-700"] { color: #047857; }
        [class*="text-rose-600"], [class*="text-rose-700"] { color: #be123c; }
        [class*="text-indigo-700"] { color: #0a6352; }
        [class*="bg-emerald-50"] { background: #ecfdf5; }
        [class*="bg-rose-50"] { background: #fff1f2; }
        [class*="bg-slate-100"] { background: #f1f5f9; }
        [class*="flex"] { display: flex; }
        [class*="justify-between"] { justify-content: space-between; }
        [class*="h-3"] { height: 12px; }
        [class*="bg-slate-200"] { background: #e2e8f0; }
        [class*="bg-emerald-500"] { background: #10b981; height: 100%; }
        [class*="bg-amber-500"] { background: #f59e0b; height: 100%; }
        [class*="bg-rose-500"] { background: #f43f5e; height: 100%; }
        [class*="rounded-full"] { border-radius: 999px; overflow: hidden; }
        [class*="space-y-2"] > * + * { margin-top: 8px; }
        [class*="space-y-6"] > * + * { margin-top: 20px; }
        [class*="block"] { display: block; }
        [class*="text-2xl"] { font-size: 22px; }
        [class*="text-xl"] { font-size: 18px; }
        [class*="text-lg"] { font-size: 16px; }
        [class*="text-xs"] { font-size: 11px; }
        [class*="p-3"] { padding: 10px; }
        [class*="p-2"] { padding: 7px; }
        [class*="mb-4"] { margin-bottom: 12px; }
        [class*="mt-10"] { margin-top: 28px; }
      </style></head><body>${node.innerHTML}</body></html>`);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => { printWindow.print(); }, 600);
  };
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center print:hidden gap-4">
        <div><h2 className="text-xl font-bold">التقارير الشاملة</h2><p className="text-xs sm:text-sm text-slate-500 mt-1">فلتر بالفترة والفصل والطالب.</p></div>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <button onClick={() => { setReportFromDate(''); setReportToDate(''); setReportChildId('all'); setReportClassroom('all'); }} className="bg-slate-500 hover:bg-slate-600 text-white px-4 py-2.5 rounded-xl text-sm font-bold w-full sm:w-auto">🔄 إعادة تعيين</button>
          <button onClick={printReport} className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-md w-full sm:w-auto">🖨️ طباعة / PDF</button>
        </div>
      </div>

      <div className={`p-4 rounded-2xl border shadow-sm print:hidden flex flex-col sm:flex-row flex-wrap gap-4 items-end ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
        <div className="flex flex-col gap-1 w-full sm:w-auto"><label className="text-xs font-bold">من تاريخ</label><input type="date" value={reportFromDate} onChange={(e) => setReportFromDate(e.target.value)} className={`px-3 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700' : 'border-slate-300'}`} /></div>
        <div className="flex flex-col gap-1 w-full sm:w-auto"><label className="text-xs font-bold">إلى تاريخ</label><input type="date" value={reportToDate} onChange={(e) => setReportToDate(e.target.value)} className={`px-3 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700' : 'border-slate-300'}`} /></div>
        <div className="flex flex-col gap-1 w-full sm:w-auto"><label className="text-xs font-bold">الفصل</label><select value={reportClassroom} onChange={(e) => { setReportClassroom(e.target.value); setReportChildId('all'); }} className={`px-3 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700' : 'border-slate-300'}`}><option value="all">كل الفصول</option>{[...new Set(children.map(c => c.classroom))].map((cls, idx) => (<option key={idx} value={cls}>{cls}</option>))}</select></div>
        <div className="flex flex-col gap-1 w-full sm:w-auto"><label className="text-xs font-bold">الطالب</label><select value={reportChildId} onChange={(e) => setReportChildId(e.target.value)} className={`px-3 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700' : 'border-slate-300'}`}><option value="all">كل الطلاب</option>{childrenForFilter.map(c => (<option key={c.id} value={c.id}>{c.name}</option>))}</select></div>
      </div>

      <div id="comprehensive-report" className="bg-white p-4 sm:p-8 rounded-3xl border shadow-sm print:border-0 print:shadow-none text-slate-900">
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

        <div className="mt-10">
          <h2 className="text-base sm:text-lg font-bold bg-indigo-50 p-2 mb-4 print:bg-transparent print:border-b">4. مؤشرات الحضور والغياب - {reportMonth}</h2>
          {attendanceIndicatorsData && attendanceIndicatorsData.recordedDays > 0 ? (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
                <div className="border p-3 rounded-xl text-center"><span className="text-xs sm:text-sm font-bold">نسبة الحضور العامة</span><span className="block text-lg sm:text-2xl font-bold text-emerald-700">{attendanceIndicatorsData.overallPercentage}%</span></div>
                <div className="border p-3 rounded-xl text-center"><span className="text-xs sm:text-sm font-bold">أيام مسجلة</span><span className="block text-lg sm:text-2xl font-bold text-indigo-700">{attendanceIndicatorsData.recordedDays}</span></div>
                <div className="border p-3 rounded-xl text-center"><span className="text-xs sm:text-sm font-bold">متوسط الحاضرين يوميًا</span><span className="block text-lg sm:text-2xl font-bold text-indigo-700">{attendanceIndicatorsData.avgPresentPerDay}</span></div>
                <div className="border p-3 rounded-xl text-center"><span className="text-xs sm:text-sm font-bold">إجمالي الغياب</span><span className="block text-lg sm:text-2xl font-bold text-rose-700">{attendanceIndicatorsData.totalAbsent}</span></div>
              </div>

              <div>
                <h3 className="font-bold mb-2">نسبة الحضور حسب الفصل</h3>
                <div className="space-y-2">
                  {attendanceIndicatorsData.classroomRows.map((row) => (
                    <div key={row.classroom} className="text-xs sm:text-sm">
                      <div className="flex justify-between font-bold"><span>{row.classroom} ({row.childrenCount} طفل)</span><span>{row.percentage === null ? 'لا توجد سجلات' : `${row.percentage}%`}</span></div>
                      <div className="h-3 bg-slate-200 rounded-full overflow-hidden"><div className={`h-full rounded-full ${(row.percentage ?? 0) >= 85 ? 'bg-emerald-500' : (row.percentage ?? 0) >= 70 ? 'bg-amber-500' : 'bg-rose-500'}`} style={{ width: `${row.percentage ?? 0}%` }} /></div>
                      <span className="text-slate-500">حضور {row.present} · غياب {row.absent}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-bold mb-2">نسبة الحضور حسب يوم الأسبوع</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {attendanceIndicatorsData.weekdayRows.map((row) => (
                    <div key={row.name} className="border p-2 rounded-xl text-center text-xs sm:text-sm"><span className="font-bold">{row.name}</span><span className="block text-base font-bold text-emerald-700">{row.percentage}%</span><span className="text-slate-500">حضور {row.present} · غياب {row.absent}</span></div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="border rounded-xl p-3">
                  <h3 className="font-bold mb-2">🏆 الأعلى حضورًا</h3>
                  {attendanceIndicatorsData.bestAttenders.length === 0 ? <p className="text-sm text-slate-500">لا توجد سجلات.</p> : attendanceIndicatorsData.bestAttenders.map((row) => (
                    <div key={row.child.id} className="flex justify-between text-xs sm:text-sm py-1 border-b last:border-0"><span className="font-bold">{row.child.name}</span><span className="text-emerald-700 font-bold">{row.percentage}% ({row.present} يوم)</span></div>
                  ))}
                </div>
                <div className="border rounded-xl p-3">
                  <h3 className="font-bold mb-2">⚠️ غياب متكرر يحتاج متابعة</h3>
                  {attendanceIndicatorsData.frequentAbsence.length === 0 ? <p className="text-sm text-emerald-700 font-bold">لا يوجد أطفال بنسبة حضور أقل من 75% أو غياب 5 أيام فأكثر.</p> : attendanceIndicatorsData.frequentAbsence.map((row) => (
                    <div key={row.child.id} className="flex justify-between text-xs sm:text-sm py-1 border-b last:border-0"><span className="font-bold">{row.child.name}</span><span className="text-rose-700 font-bold">{row.percentage}% · غياب {row.absent} يوم</span></div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500 font-bold">لا توجد سجلات حضور في الشهر المختار لعرض المؤشرات.</p>
          )}
        </div>

        <div className="mt-10">
          <h2 className="text-base sm:text-lg font-bold bg-indigo-50 p-2 mb-4 print:bg-transparent print:border-b">5. كشف حضور يومي لكل طفل - {reportMonth}</h2>
          <p className="text-xs text-slate-500 font-bold mb-3">✓ حاضر · ✗ غائب · — لم يسجل. اسحب الجدول يمينًا وشمالًا على الموبايل لرؤية كل أيام الشهر.</p>
          <div className="overflow-x-auto print:overflow-visible">
            <table className="text-right border-collapse border border-slate-300 text-xs">
              <thead>
                <tr className="bg-slate-100">
                  <th className="p-2 border sticky right-0 bg-slate-100 min-w-[110px]">الطفل</th>
                  {attendanceGridData?.days.map((day) => (<th key={day} className="p-1 border text-center min-w-[28px]">{day}</th>))}
                  <th className="p-2 border text-center">حضور</th>
                  <th className="p-2 border text-center">غياب</th>
                  <th className="p-2 border text-center">النسبة</th>
                </tr>
              </thead>
              <tbody>
                {attendanceGridData?.rows.map((row) => (
                  <tr key={row.child.id}>
                    <td className="p-2 border font-bold sticky right-0 bg-white">{row.child.name}<span className="block text-[10px] text-slate-500 font-normal">{row.child.classroom || ''}</span></td>
                    {attendanceGridData.days.map((day) => {
                      const mark = row.marks[day];
                      return (<td key={day} className={`p-1 border text-center font-bold ${mark === 'present' ? 'text-emerald-600 bg-emerald-50' : mark === 'absent' ? 'text-rose-600 bg-rose-50' : 'text-slate-300'}`}>{mark === 'present' ? '✓' : mark === 'absent' ? '✗' : '—'}</td>);
                    })}
                    <td className="p-2 border text-center font-bold text-emerald-600">{row.present}</td>
                    <td className="p-2 border text-center font-bold text-rose-600">{row.absent}</td>
                    <td className="p-2 border text-center font-bold">{row.percentage === null ? '—' : `${row.percentage}%`}</td>
                  </tr>
                ))}
                {(!attendanceGridData || attendanceGridData.rows.length === 0) && (<tr><td colSpan="4" className="p-4 text-center">لا يوجد أطفال مطابقين للفلتر.</td></tr>)}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
