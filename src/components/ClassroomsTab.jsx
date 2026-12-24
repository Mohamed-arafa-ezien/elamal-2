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
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {classrooms.map(cls => (
        <div key={cls.id} className={`p-4 sm:p-6 rounded-3xl border shadow-sm flex justify-between items-center ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
          <div><h3 className="font-bold text-base sm:text-lg">{cls.name}</h3><p className="text-slate-400 text-xs mt-1">المشرفة: {cls.supervisor}</p></div>
          {hasPermission('manageUsers') && <button onClick={() => deleteClassroom(cls.id)} className="text-rose-600 hover:bg-rose-50 p-2 rounded-xl">🗑️</button>}
        </div>
      ))}
    </div>
  </div>
  );
}
