import React from 'react';

export default function ActivitiesTab({
  isDarkMode,
  activities,
  newActivityTitle,
  setNewActivityTitle,
  newActivityCategory,
  setNewActivityCategory,
  newActivityTime,
  setNewActivityTime,
  handleAddActivity,
  deleteActivity,
}) {
  return (
  <div className="space-y-6 print:hidden">
    <div className={`p-4 sm:p-6 rounded-3xl border shadow-sm ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
      <h2 className="text-xl font-bold mb-4">جدول الأنشطة اليومية</h2>
      <form onSubmit={handleAddActivity} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <input type="text" value={newActivityTitle} onChange={(e) => setNewActivityTitle(e.target.value)} placeholder="عنوان النشاط..." className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700' : 'border-slate-300'}`} required />
        <select value={newActivityCategory} onChange={(e) => setNewActivityCategory(e.target.value)} className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700' : 'border-slate-300'}`}><option value="إنجاز">إنجاز</option><option value="وجبات">وجبات</option></select>
        <input type="text" value={newActivityTime} onChange={(e) => setNewActivityTime(e.target.value)} placeholder="الوقت..." className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700' : 'border-slate-300'}`} required />
        <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2 rounded-xl text-sm w-full">إضافة نشاط ➕</button>
      </form>
    </div>
    {activities.length === 0 && <div className={`p-10 rounded-3xl border border-dashed text-center ${isDarkMode ? 'border-slate-600 text-slate-400' : 'border-indigo-200 text-slate-500'}`}><p className="text-4xl mb-2">📅</p><p className="font-bold">لسه ما فيش أنشطة النهاردة</p><p className="text-sm mt-1">أضف أول نشاط من النموذج اللي فوق.</p></div>}
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {activities.map(act => (
        <div key={act.id} className={`p-4 sm:p-5 rounded-2xl border shadow-sm flex justify-between items-center ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
          <div><h3 className="font-extrabold text-sm sm:text-base mb-1">{act.title}</h3><p className="text-slate-400 text-xs">الوقت: {act.time}</p>{act.category && <span className="inline-block mt-2 bg-indigo-50 text-indigo-700 text-[11px] font-bold px-2.5 py-1 rounded-full">{act.category}</span>}</div>
          <button onClick={() => deleteActivity(act.id)} className="text-rose-600 hover:bg-rose-50 w-11 h-11 flex items-center justify-center rounded-xl shrink-0" aria-label="حذف النشاط">🗑️</button>
        </div>
      ))}
    </div>
  </div>
  );
}
