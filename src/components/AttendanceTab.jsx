import React from 'react';

export default function AttendanceTab({
  settings, isDarkMode, attendanceSearchQuery, setAttendanceSearchQuery, attendanceFilterClassroom, setAttendanceFilterClassroom, classrooms, attendanceDisplayChildren, handleStatusChange,
}) {
  return (
    <div className="space-y-6">
      <div className="hidden print:block text-center mb-6 border-b-2 border-slate-800 pb-4">
        <h1 className="text-2xl font-bold">{settings.name} - تقرير الحضور اليومي</h1>
        <p className="text-sm text-slate-500">تاريخ الطباعة: {new Date().toLocaleDateString('ar-EG')}</p>
      </div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:hidden">
        <h2 className="text-xl font-bold">سجل الحضور</h2>
        <div className="flex flex-wrap gap-2 w-full md:w-auto">
          <input type="text" placeholder="🔍 بحث..." value={attendanceSearchQuery} onChange={(e) => setAttendanceSearchQuery(e.target.value)} className={`px-4 py-2 rounded-xl text-sm border w-full sm:w-auto ${isDarkMode ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`} />
          <select value={attendanceFilterClassroom} onChange={(e) => setAttendanceFilterClassroom(e.target.value)} className={`px-4 py-2 rounded-xl text-sm border w-full sm:w-auto ${isDarkMode ? 'bg-slate-700 border-slate-600' : 'bg-white border-slate-300'}`}>
            <option value="all">كل الفصول</option>
            {classrooms.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
          </select>
          <button onClick={() => window.print()} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-md w-full sm:w-auto">🖨️ طباعة</button>
        </div>
      </div>
      <div className="space-y-3 md:hidden print:hidden">
        {attendanceDisplayChildren.length === 0 ? (
          <div className={`p-10 rounded-3xl border border-dashed text-center ${isDarkMode ? 'border-slate-600 text-slate-400' : 'border-indigo-200 text-slate-500'}`}>
            <p className="text-4xl mb-2">📋</p><p className="font-bold">لا يوجد أطفال مطابقين</p>
            <p className="text-sm mt-1">غيّر البحث أو اختر فصل تاني.</p>
          </div>
        ) : attendanceDisplayChildren.map(child => (
          <div key={child.id} className={`p-4 rounded-3xl border shadow-soft ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-indigo-100'}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-extrabold truncate">{child.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{child.classroom}{child.checkIn ? ` • ${child.checkIn}` : ''}</p>
              </div>
              <span className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-extrabold ${child.status === 'present' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{child.status === 'present' ? 'حاضر ✔️' : 'غائب ✖️'}</span>
            </div>
            <div className="flex gap-2 mt-3">
              <button onClick={() => handleStatusChange(child.id, 'present')} className={`flex-1 min-h-[48px] rounded-2xl text-sm font-extrabold transition ${child.status === 'present' ? 'bg-emerald-500 text-white shadow-soft' : 'bg-emerald-50 text-emerald-700'}`}>حاضر ✔️</button>
              <button onClick={() => handleStatusChange(child.id, 'absent')} className={`flex-1 min-h-[48px] rounded-2xl text-sm font-extrabold transition ${child.status === 'absent' ? 'bg-rose-500 text-white shadow-soft' : 'bg-rose-50 text-rose-700'}`}>غائب ✖️</button>
            </div>
          </div>
        ))}
      </div>
      <div className={`hidden md:block print:block rounded-3xl border shadow-sm print:border-0 ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
        <div className="overflow-x-auto print:overflow-visible">
          <table className="w-full text-right border-collapse min-w-[500px]">
            <thead><tr className={`text-xs ${isDarkMode ? 'bg-slate-700' : 'bg-slate-100'}`}><th className="p-3 sm:p-4 font-bold">الطفل</th><th className="p-3 sm:p-4 font-bold">الفصل</th><th className="p-3 sm:p-4 font-bold">الحالة</th><th className="p-3 sm:p-4 font-bold">الوقت</th><th className="p-3 sm:p-4 text-center print:hidden">التحكم</th></tr></thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {attendanceDisplayChildren.length === 0 ? (
                <tr><td colSpan="5" className="p-8 text-center text-slate-400">لا يوجد أطفال مطابقين.</td></tr>
              ) : (
                attendanceDisplayChildren.map(child => (
                  <tr key={child.id} className="print:border-b">
                    <td className="p-3 sm:p-4 font-semibold">{child.name}</td><td className="p-3 sm:p-4 text-[10px] sm:text-xs">{child.classroom}</td>
                    <td className={`p-3 sm:p-4 font-bold ${child.status === 'present' ? 'text-emerald-500' : 'text-rose-500'}`}>{child.status === 'present' ? 'حاضر ✔️' : 'غائب ✖️'}</td>
                    <td className="p-3 sm:p-4 text-[10px] sm:text-xs">{child.checkIn}</td>
                    <td className="p-3 sm:p-4 text-center space-x-1 sm:space-x-2 print:hidden whitespace-nowrap">
                      <button onClick={() => handleStatusChange(child.id, 'present')} className={`px-2 sm:px-3 py-1 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold ${child.status === 'present' ? 'bg-emerald-500 text-white' : 'bg-slate-200'}`}>حاضر ✔️</button>
                      <button onClick={() => handleStatusChange(child.id, 'absent')} className={`px-2 sm:px-3 py-1 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold ${child.status === 'absent' ? 'bg-rose-500 text-white' : 'bg-slate-200'}`}>غائب ✖️</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
