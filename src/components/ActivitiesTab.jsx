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
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {activities.map(act => (
        <div key={act.id} className={`p-4 sm:p-5 rounded-2xl border shadow-sm flex justify-between items-center ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
          <div><h3 className="font-bold text-sm sm:text-base mb-1">{act.title}</h3><p className="text-slate-400 text-xs">الوقت: {act.time}</p></div>
          <button onClick={() => deleteActivity(act.id)} className="text-rose-600 hover:bg-rose-50 p-2 rounded-xl">🗑️</button>
        </div>
      ))}
    </div>
  </div>
  );
}
