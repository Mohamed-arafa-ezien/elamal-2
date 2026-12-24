import React from 'react';
import { SafetyFormFields, SafetyDetails, SafetyAlertBadge } from './ChildSafety.jsx';

export default function ChildrenTab({
  settings, isDarkMode, hasPermission, searchChildQuery, setSearchChildQuery, downloadCSV, children, editingChildId, handleSaveChild, newChildName, setNewChildName, newChildDob, setNewChildDob, newChildJoinDate, setNewChildJoinDate, newChildPhone, setNewChildPhone, newChildMonthlyFee, setNewChildMonthlyFee, newChildClassroom, setNewChildClassroom, classrooms, childSafety, setChildSafety, newChildAllergies, setNewChildAllergies, newChildBloodType, setNewChildBloodType, cancelEditChild, searchedChildren, calculateTotalDueFee, expandedChildId, setExpandedChildId, startEditChild, deleteChild,
}) {
  return (
    <div className="space-y-6">
      <div className="hidden print:block text-center mb-6 border-b-2 border-slate-800 pb-4">
        <h1 className="text-2xl font-bold">{settings.name} - تقرير بيانات الأطفال</h1>
        <p className="text-sm text-slate-500">تاريخ الطباعة: {new Date().toLocaleDateString('ar-EG')}</p>
      </div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:hidden">
        <h2 className="text-xl font-bold">قائمة الأطفال</h2>
        <div className="flex flex-wrap gap-2 w-full md:w-auto">
          <input type="text" placeholder="🔍 ابحث..." value={searchChildQuery} onChange={(e) => setSearchChildQuery(e.target.value)} className={`px-4 py-2 rounded-xl text-sm border w-full sm:w-auto ${isDarkMode ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`} />
          <button onClick={() => downloadCSV(children.map(c => ({ 'اسم الطفل': c.name, 'تاريخ الدخول': c.joinDate, 'رقم ولي الأمر': c.phone, 'الفصل': c.classroom, 'القسط': c.monthlyFee, 'المدفوع': c.paidFee })), 'بيانات_الأطفال', ['اسم الطفل', 'تاريخ الدخول', 'رقم ولي الأمر', 'الفصل', 'القسط', 'المدفوع'])} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-md transition w-full sm:w-auto">📊 تصدير</button>
          <button onClick={() => window.print()} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-md transition w-full sm:w-auto">🖨️ طباعة</button>
        </div>
      </div>

      {hasPermission('addChild') && (
        <div className={`p-4 sm:p-6 rounded-3xl border shadow-sm print:hidden ${editingChildId ? 'border-indigo-400 bg-indigo-50/30' : isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
          <h2 className="text-lg font-bold mb-4">{editingChildId ? '✏️ تعديل بيانات الطفل' : 'إضافة طفل جديد'}</h2>
          <form onSubmit={handleSaveChild} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            <label className="block"><span className="block text-xs font-bold mb-1">اسم الطفل *</span><input type="text" value={newChildName} onChange={(e) => setNewChildName(e.target.value)} placeholder="اسم الطفل..." className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700 border-slate-600' : 'border-slate-300'}`} required /></label>
            <label className="block"><span className="block text-xs font-bold mb-1">تاريخ ميلاد الطفل *</span><input type="date" value={newChildDob} onChange={(e) => setNewChildDob(e.target.value)} className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700 border-slate-600' : 'border-slate-300'}`} required /></label>
            <label className="block"><span className="block text-xs font-bold mb-1">تاريخ الالتحاق بالحضانة *</span><input type="date" value={newChildJoinDate} onChange={(e) => setNewChildJoinDate(e.target.value)} className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700 border-slate-600' : 'border-slate-300'}`} required /></label>
            <label className="block"><span className="block text-xs font-bold mb-1">رقم ولي الأمر (واتساب) *</span><input type="tel" value={newChildPhone} onChange={(e) => setNewChildPhone(e.target.value)} placeholder="01xxxxxxxxx" className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700 border-slate-600' : 'border-slate-300'}`} required /></label>
            <label className="block"><span className="block text-xs font-bold mb-1">القسط الشهري (جنيه) *</span><input type="number" value={newChildMonthlyFee} onChange={(e) => setNewChildMonthlyFee(e.target.value)} placeholder="مثال: 500" className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700 border-slate-600' : 'border-slate-300'}`} required /></label>
            <select value={newChildClassroom} onChange={(e) => setNewChildClassroom(e.target.value)} className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700 border-slate-600' : 'border-slate-300'}`}>
              {classrooms.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
            <SafetyFormFields
              safety={childSafety}
              setSafety={setChildSafety}
              allergies={newChildAllergies}
              setAllergies={setNewChildAllergies}
              bloodType={newChildBloodType}
              setBloodType={setNewChildBloodType}
              isDarkMode={isDarkMode}
            />
            <div className="flex flex-col sm:flex-row gap-2 md:col-span-4 mt-2">
              <button type="submit" className={`flex-1 ${editingChildId ? 'bg-amber-600 hover:bg-amber-700' : 'bg-indigo-600 hover:bg-indigo-700'} text-white font-semibold px-4 py-2 rounded-xl text-sm transition`}>
                {editingChildId ? 'تحديث البيانات ✔️' : 'إضافة الطفل ➕'}
              </button>
              {editingChildId && (
                <button type="button" onClick={cancelEditChild} className="bg-slate-400 hover:bg-slate-500 text-white font-semibold px-4 py-2 rounded-xl text-sm transition">إلغاء ❌</button>
              )}
            </div>
          </form>
        </div>
      )}

      {searchedChildren.length === 0 && (
        <div className={`p-10 rounded-3xl border border-dashed text-center print:hidden ${isDarkMode ? 'border-slate-600 text-slate-400' : 'border-indigo-200 text-slate-500'}`}>
          <p className="text-4xl mb-2">👶</p>
          <p className="font-bold">{children.length === 0 ? 'لسه ما فيش أطفال مسجلين' : 'ما لقيناش طفل بالاسم ده'}</p>
          <p className="text-sm mt-1">{children.length === 0 ? 'أضف أول طفل من النموذج اللي فوق.' : 'جرّب اسم تاني أو امسح البحث.'}</p>
        </div>
      )}
      <div className="space-y-3 md:hidden print:hidden">
        {searchedChildren.map(child => {
          const totalDue = calculateTotalDueFee(child);
          const balance = totalDue - (Number(child.paidFee) || 0);
          return (
            <div key={child.id} className={`p-4 rounded-3xl border shadow-soft ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-indigo-100'}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-extrabold truncate">{child.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{child.classroom} • ولي الأمر: <span dir="ltr">{child.phone}</span></p>
                </div>
                {(hasPermission('viewFees') || hasPermission('viewAccounting')) && (
                  <span className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-extrabold ${balance <= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>{balance <= 0 ? 'مخالص ✔️' : `متبقي ${balance} ج.م`}</span>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5 mt-3">
                <SafetyAlertBadge child={child} />
                {child.bloodType && <span className="bg-red-50 text-red-700 px-2 py-1 rounded-full text-[11px] font-bold">فصيلة الدم: {child.bloodType}</span>}
                {(hasPermission('viewFees') || hasPermission('viewAccounting')) && <span className="bg-indigo-50 text-indigo-800 px-2 py-1 rounded-full text-[11px] font-bold">القسط {child.monthlyFee} • المدفوع {child.paidFee}</span>}
              </div>
              <button onClick={() => setExpandedChildId(expandedChildId === child.id ? null : child.id)} className={`w-full min-h-[44px] rounded-2xl text-sm font-extrabold mt-3 ${isDarkMode ? 'bg-slate-700 text-slate-100' : 'bg-rose-50 text-rose-800'}`}>
                {expandedChildId === child.id ? 'إخفاء ملف الأمان ▲' : '🛡️ ملف أمان الطفل ▼'}
              </button>
              {expandedChildId === child.id && <div className="mt-3"><SafetyDetails child={child} isDarkMode={isDarkMode} /></div>}
              {(hasPermission('deleteChild') || hasPermission('addChild')) && (
                <div className="flex gap-2 mt-3">
                  {hasPermission('addChild') && <button onClick={() => startEditChild(child)} className="flex-1 min-h-[44px] rounded-2xl bg-indigo-50 text-indigo-800 text-sm font-extrabold">✏️ تعديل</button>}
                  {hasPermission('deleteChild') && <button onClick={() => deleteChild(child.id)} className="flex-1 min-h-[44px] rounded-2xl bg-rose-50 text-rose-700 text-sm font-extrabold">🗑️ حذف</button>}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className={`hidden md:block print:block rounded-3xl border shadow-sm print:border-0 print:shadow-none ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
        <div className="overflow-x-auto print:overflow-visible">
          <table className="w-full text-right border-collapse min-w-[600px]">
            <thead>
              <tr className={`text-xs ${isDarkMode ? 'bg-slate-700' : 'bg-slate-100'}`}>
                <th className="p-3 sm:p-4 font-bold">اسم الطفل</th>
                <th className="p-3 sm:p-4 font-bold">بيانات طبية 🩸</th>
                <th className="p-3 sm:p-4 font-bold">ولي الأمر</th>
                {(hasPermission('viewFees') || hasPermission('viewAccounting')) && (<><th className="p-3 sm:p-4 font-bold">القسط</th><th className="p-3 sm:p-4 font-bold">المستحق</th><th className="p-3 sm:p-4 font-bold">المدفوع</th><th className="p-3 sm:p-4 font-bold">المتبقي</th></>)}
                {(hasPermission('deleteChild') || hasPermission('addChild')) && <th className="p-3 sm:p-4 font-bold text-center print:hidden">إجراءات</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {searchedChildren.map(child => {
                const totalDue = calculateTotalDueFee(child);
                const balance = totalDue - (Number(child.paidFee) || 0);
                return (
                  <React.Fragment key={child.id}>
                  <tr className={`transition print:border-b ${isDarkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-50'}`}>
                    <td className="p-3 sm:p-4 font-semibold">{child.name}</td>
                    <td className="p-3 sm:p-4"><div className="flex flex-col items-start gap-1 text-[10px] sm:text-[11px]"><SafetyAlertBadge child={child} />{child.bloodType && <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded font-bold">فصيلة: {child.bloodType}</span>}<button onClick={() => setExpandedChildId(expandedChildId === child.id ? null : child.id)} className="text-rose-700 font-extrabold min-h-[44px] print:hidden">🛡️ ملف الأمان {expandedChildId === child.id ? '▲' : '▼'}</button></div></td>
                    <td className="p-3 sm:p-4 font-mono text-[10px] sm:text-xs">{child.phone}</td>
                    {(hasPermission('viewFees') || hasPermission('viewAccounting')) && (<><td className="p-3 sm:p-4 font-bold">{child.monthlyFee}</td><td className="p-3 sm:p-4 font-bold text-indigo-500">{totalDue}</td><td className="p-3 sm:p-4 font-bold text-emerald-500">{child.paidFee}</td><td className="p-3 sm:p-4 font-bold text-amber-500">{balance}</td></>)}
                    {(hasPermission('deleteChild') || hasPermission('addChild')) && (
                      <td className="p-3 sm:p-4 text-center print:hidden space-x-1 space-x-reverse whitespace-nowrap">
                        {hasPermission('addChild') && <button onClick={() => startEditChild(child)} className="text-indigo-600 hover:bg-indigo-50 w-11 h-11 inline-flex items-center justify-center rounded-xl transition" title="تعديل">✏️</button>}
                        {hasPermission('deleteChild') && <button onClick={() => deleteChild(child.id)} className="text-rose-600 hover:bg-rose-50 w-11 h-11 inline-flex items-center justify-center rounded-xl transition" title="حذف">🗑️</button>}
                      </td>
                    )}
                  </tr>
                  {expandedChildId === child.id && (
                    <tr className="print:hidden"><td colSpan="9" className="p-3 sm:p-4"><SafetyDetails child={child} isDarkMode={isDarkMode} /></td></tr>
                  )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
