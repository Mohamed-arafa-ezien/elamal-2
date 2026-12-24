import React from 'react';
import { PERMISSION_LIST, DEFAULT_ROLE_PERMISSIONS } from '../lib/permissions.js';

export default function PermissionsTab({
  isDarkMode, editingUserId, users, selectedUserId, setSelectedUserId, startEditUser, deleteUser, userPermissions, toggleUserPermission, firebaseMode, newName, setNewName, newUsername, setNewUsername, newPassword, setNewPassword, newRole, setNewRole, handleSaveUser, cancelEditUser, handleResetUserPassword,
}) {
  return (
    <div className="space-y-6 print:hidden">
      <div className={`p-4 sm:p-6 rounded-3xl border shadow-sm ${editingUserId ? 'border-amber-400 bg-amber-50/30' : isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
        <h2 className="text-lg sm:text-xl font-bold mb-4">{editingUserId ? '✏️ تعديل بيانات المستخدم' : 'إدارة الصلاحيات والمستخدمين'}</h2>
    
        <div className="flex flex-col md:flex-row gap-6 mb-6">
          <div className={`w-full md:w-1/3 border-b md:border-b-0 md:border-l pb-4 md:pb-0 md:pl-4 ${isDarkMode ? 'border-slate-700' : 'border-slate-100'}`}>
            <h3 className="font-bold mb-3 text-sm">اختر المستخدم:</h3>
            <div className="space-y-2">
              {users.map(u => (
                <button key={u.id} onClick={() => setSelectedUserId(u.id)} className={`w-full text-right px-4 py-3 rounded-xl transition border ${selectedUserId === u.id ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : `hover:bg-slate-100 ${isDarkMode ? 'border-slate-600' : 'bg-white border-slate-200'}`}`}>
                  <div className="flex justify-between items-center">
                    <span className="block font-bold text-sm">{u.name}</span>
                    <div className="flex gap-1">
                      <button onClick={(e) => { e.stopPropagation(); startEditUser(u); }} className="w-10 h-10 inline-flex items-center justify-center text-indigo-600 hover:bg-indigo-100 rounded-xl text-sm">✏️</button>
                      {u.role !== 'admin' && <button onClick={(e) => { e.stopPropagation(); deleteUser(u.id); }} className="w-10 h-10 inline-flex items-center justify-center text-rose-600 hover:bg-rose-100 rounded-xl text-sm">🗑️</button>}
                    </div>
                  </div>
                  <span className="text-xs">{u.roleLabel}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="w-full md:w-2/3 overflow-x-auto">
            {selectedUserId ? (
              <div className={`border rounded-xl min-w-[300px] ${isDarkMode ? 'border-slate-600' : 'border-slate-200'}`}>
                <table className="w-full text-right">
                  <thead><tr className={`text-xs sm:text-sm ${isDarkMode ? 'bg-slate-700' : 'bg-slate-50'}`}><th className="p-2 sm:p-3">الصلاحية</th><th className="p-2 sm:p-3 text-center">السماح</th></tr></thead>
                  <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                    {PERMISSION_LIST.map(perm => {
                      const user = users.find(u => u.id === selectedUserId);
                      const isAdmin = user?.role === 'admin';
                      const isAllowed = isAdmin ? true : (userPermissions[selectedUserId]?.[perm.key] ?? DEFAULT_ROLE_PERMISSIONS[user?.role]?.[perm.key]);
                      return (
                        <tr key={perm.key}><td className="p-2 sm:p-3">{perm.label}</td><td className="p-2 sm:p-3 text-center"><input type="checkbox" checked={isAllowed} onChange={() => toggleUserPermission(selectedUserId, perm.key)} disabled={isAdmin} className="w-6 h-6 accent-indigo-600" /></td></tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (<div className="text-center text-slate-400 py-10">اختر مستخدم من القائمة</div>)}
          </div>
        </div>

        <div className={`p-4 rounded-xl border ${isDarkMode ? 'border-slate-600 bg-slate-700' : 'border-slate-200 bg-slate-50'}`}>
          <h3 className="text-base sm:text-lg font-bold mb-3">{editingUserId ? 'تحديث بيانات المستخدم' : 'إضافة مستخدم جديد'}</h3>
          <form onSubmit={handleSaveUser} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="الاسم الكامل..." className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-800 border-slate-600' : 'border-slate-300'}`} required />
            <input type={firebaseMode ? 'email' : 'text'} value={newUsername} onChange={(e) => setNewUsername(e.target.value)} placeholder={firebaseMode ? 'البريد الإلكتروني...' : 'اسم المستخدم...'} disabled={firebaseMode && Boolean(editingUserId)} className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-800 border-slate-600' : 'border-slate-300'}`} required />
            {firebaseMode && editingUserId ? (
              <button type="button" onClick={() => handleResetUserPassword(users.find(u => u.id === editingUserId))} className="px-4 py-2 border border-indigo-300 text-indigo-700 rounded-xl text-sm w-full">ابعت رابط إعادة تعيين كلمة المرور 📧</button>
            ) : (
              <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" placeholder={editingUserId ? "كلمة مرور جديدة (سيبها فاضية لو مش هتغيّرها)..." : "كلمة المرور (8 حروف على الأقل)..."} className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-800 border-slate-600' : 'border-slate-300'}`} />
            )}
            <div className="flex flex-col sm:flex-row gap-2">
              <select value={newRole} onChange={(e) => setNewRole(e.target.value)} className={`flex-1 px-3 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-800 border-slate-600' : 'border-slate-300'}`}><option value="admin">مدير النظام</option><option value="teacher">معلمة</option><option value="accountant">محاسب</option></select>
              <button type="submit" className={`${editingUserId ? 'bg-amber-600 hover:bg-amber-700' : 'bg-indigo-600 hover:bg-indigo-700'} text-white font-semibold px-4 py-2 rounded-xl text-sm transition w-full sm:w-auto`}>{editingUserId ? 'تحديث ✔️' : 'إضافة ➕'}</button>
              {editingUserId && (
                <button type="button" onClick={cancelEditUser} className="bg-slate-400 hover:bg-slate-500 text-white font-semibold px-4 py-2 rounded-xl text-sm transition w-full sm:w-auto">إلغاء ❌</button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
