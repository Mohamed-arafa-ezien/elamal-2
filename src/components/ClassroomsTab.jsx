import React from 'react';

export default function ClassroomsTab({
  isDarkMode,
  hasPermission,
  classrooms,
  newClassroomName,
  setNewClassroomName,
  newClassroomSupervisor,
  setNewClassroomSupervisor,
  newClassroomAge,
  setNewClassroomAge,
  handleAddClassroom,
  deleteClassroom,
}) {
  return (
  <div className="space-y-6 print:hidden">
    <div className={`p-4 sm:p-6 rounded-3xl border shadow-sm ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
      <h2 className="text-xl font-bold mb-4">إدارة الفصول الدراسية</h2>
      {hasPermission('manageUsers') && (
        <form onSubmit={handleAddClassroom} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input type="text" value={newClassroomName} onChange={(e) => setNewClassroomName(e.target.value)} placeholder="اسم الفصل..." className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700' : 'border-slate-300'}`} required />
          <input type="text" value={newClassroomSupervisor} onChange={(e) => setNewClassroomSupervisor(e.target.value)} placeholder="المشرفة..." className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700' : 'border-slate-300'}`} />
          <input type="text" value={newClassroomAge} onChange={(e) => setNewClassroomAge(e.target.value)} placeholder="الفئة العمرية..." className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700' : 'border-slate-300'}`} />
          <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2 rounded-xl text-sm w-full">إضافة فصل ➕</button>
        </form>
      )}
    </div>
    {classrooms.length === 0 && <div className={`p-10 rounded-3xl border border-dashed text-center ${isDarkMode ? 'border-slate-600 text-slate-400' : 'border-indigo-200 text-slate-500'}`}><p className="text-4xl mb-2">🏫</p><p className="font-bold">لسه ما فيش فصول</p><p className="text-sm mt-1">أضف أول فصل من النموذج اللي فوق.</p></div>}
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {classrooms.map(cls => (
        <div key={cls.id} className={`p-4 sm:p-6 rounded-3xl border shadow-sm flex justify-between items-center ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
          <div><h3 className="font-extrabold text-base sm:text-lg">{cls.name}</h3><p className="text-slate-400 text-xs mt-1">المشرفة: {cls.supervisor}</p>{cls.ageGroup && <span className="inline-block mt-2 bg-amber-100 text-amber-800 text-[11px] font-bold px-2.5 py-1 rounded-full">{cls.ageGroup}</span>}</div>
          {hasPermission('manageUsers') && <button onClick={() => deleteClassroom(cls.id)} className="text-rose-600 hover:bg-rose-50 w-11 h-11 flex items-center justify-center rounded-xl shrink-0" aria-label="حذف الفصل">🗑️</button>}
        </div>
      ))}
    </div>
  </div>
  );
}
