import React from 'react';

export default function AccountingTab({
  settings, isDarkMode, downloadCSV, revenues, expenses, totalPaidRevenue, totalExpenses, netIncome, deleteRevenue, hasPermission, handleAddExpense, newExpenseTitle, setNewExpenseTitle, newExpenseAmount, setNewExpenseAmount, newExpenseCategory, setNewExpenseCategory, deleteExpense,
}) {
  return (
    <div className="space-y-6">
      <div className="hidden print:block text-center mb-6 border-b-2 border-slate-800 pb-4">
        <h1 className="text-2xl font-bold">{settings.name} - التقرير المالي</h1>
        <p className="text-sm text-slate-500">تاريخ الطباعة: {new Date().toLocaleDateString('ar-EG')}</p>
      </div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 print:hidden">
        <h2 className="text-xl font-bold">الإيرادات والمصروفات</h2>
        <div className="flex gap-2 w-full sm:w-auto">
          <button onClick={() => downloadCSV([...revenues.map(r => ({ 'النوع': 'إيراد', 'التاريخ': r.date, 'البيان': r.title, 'المبلغ': r.amount })), ...expenses.map(e => ({ 'النوع': 'مصروف', 'التاريخ': e.date, 'البيان': e.title, 'المبلغ': e.amount }))], 'التقرير_المالي', ['النوع', 'التاريخ', 'البيان', 'المبلغ'])} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-md flex-1 sm:flex-none">📊 تصدير</button>
          <button onClick={() => window.print()} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-md flex-1 sm:flex-none">🖨️ طباعة</button>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className={`p-4 sm:p-5 rounded-2xl border shadow-sm print:border-slate-800 print:rounded-none ${isDarkMode ? 'bg-slate-800' : 'bg-white'}`}><span className="text-xs font-semibold">إجمالي الإيرادات</span><h3 className="text-xl sm:text-2xl font-bold text-emerald-500 print:text-black">{totalPaidRevenue}</h3></div>
        <div className={`p-4 sm:p-5 rounded-2xl border shadow-sm print:border-slate-800 print:rounded-none ${isDarkMode ? 'bg-slate-800' : 'bg-white'}`}><span className="text-xs font-semibold">إجمالي المصروفات</span><h3 className="text-xl sm:text-2xl font-bold text-rose-500 print:text-black">{totalExpenses}</h3></div>
        <div className={`p-4 sm:p-5 rounded-2xl border shadow-sm print:border-slate-800 print:rounded-none ${isDarkMode ? 'bg-slate-800' : 'bg-white'}`}><span className="text-xs font-semibold">صافي الربح</span><h3 className={`text-xl sm:text-2xl font-bold print:text-black ${netIncome >= 0 ? 'text-indigo-500' : 'text-rose-500'}`}>{netIncome}</h3></div>
      </div>
      <div className={`rounded-3xl border shadow-sm mt-6 print:border-0 ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
        <div className="p-3 sm:p-4 bg-emerald-50 border-b print:bg-transparent"><h4 className="font-bold text-emerald-800 text-sm print:text-black">سجل الإيرادات</h4></div>
        <div className="overflow-x-auto print:overflow-visible">
          <table className="w-full text-right border-collapse sm:min-w-[400px]">
            <thead><tr className={`text-xs ${isDarkMode ? 'bg-slate-700' : 'bg-slate-100'}`}><th className="p-3 sm:p-4 font-bold">التاريخ</th><th className="p-3 sm:p-4 font-bold">البيان</th><th className="p-3 sm:p-4 font-bold">المبلغ</th><th className="p-3 sm:p-4 text-center print:hidden">حذف</th></tr></thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {revenues.length === 0 && (<tr><td colSpan="4" className="p-8 text-center text-slate-400 font-semibold">لسه ما فيش إيرادات مسجلة.</td></tr>)}
              {revenues.map(rev => (<tr key={rev.id} className="print:border-b"><td className="p-3 sm:p-4 font-mono text-[10px] sm:text-xs">{rev.date}</td><td className="p-3 sm:p-4 font-semibold">{rev.title}</td><td className="p-3 sm:p-4 font-bold text-emerald-500 print:text-black">{rev.amount}</td><td className="p-3 sm:p-4 text-center print:hidden"><button onClick={() => deleteRevenue(rev.id)} className="text-rose-600 w-11 h-11 inline-flex items-center justify-center rounded-xl hover:bg-rose-50">🗑️</button></td></tr>))}
            </tbody>
          </table>
        </div>
      </div>
      {hasPermission('addExpense') && (
        <div className={`p-4 sm:p-6 rounded-3xl border shadow-sm print:hidden mt-6 ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
          <h3 className="text-lg font-bold mb-3">تسجيل مصروف جديد</h3>
          <form onSubmit={handleAddExpense} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input type="text" value={newExpenseTitle} onChange={(e) => setNewExpenseTitle(e.target.value)} placeholder="بيان المصروف..." className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700 border-slate-600' : 'border-slate-300'}`} required />
            <input type="number" value={newExpenseAmount} onChange={(e) => setNewExpenseAmount(e.target.value)} placeholder="المبلغ..." className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700 border-slate-600' : 'border-slate-300'}`} required />
            <select value={newExpenseCategory} onChange={(e) => setNewExpenseCategory(e.target.value)} className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700 border-slate-600' : 'border-slate-300'}`}><option value="أجور ورواتب">أجور ورواتب</option><option value="إيجار ومرافق">إيجار ومرافق</option><option value="مستلزمات تعليمية">مستلزمات تعليمية</option><option value="صيانة وتشغيل">صيانة وتشغيل</option></select>
            <button type="submit" className="bg-rose-600 hover:bg-rose-700 text-white font-semibold px-4 py-2 rounded-xl text-sm w-full">إضافة مصروف ➕</button>
          </form>
        </div>
      )}
      <div className={`rounded-3xl border shadow-sm mt-6 print:border-0 ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
        <div className="p-3 sm:p-4 bg-rose-50 border-b print:bg-transparent"><h4 className="font-bold text-rose-800 text-sm print:text-black">سجل المصروفات</h4></div>
        <div className="overflow-x-auto print:overflow-visible">
          <table className="w-full text-right border-collapse sm:min-w-[400px]">
            <thead><tr className={`text-xs ${isDarkMode ? 'bg-slate-700' : 'bg-slate-100'}`}><th className="p-3 sm:p-4 font-bold">التاريخ</th><th className="p-3 sm:p-4 font-bold">البيان</th><th className="p-3 sm:p-4 font-bold">المبلغ</th><th className="p-3 sm:p-4 text-center print:hidden">حذف</th></tr></thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {expenses.length === 0 && (<tr><td colSpan="4" className="p-8 text-center text-slate-400 font-semibold">لسه ما فيش مصروفات مسجلة.</td></tr>)}
              {expenses.map(exp => (<tr key={exp.id} className="print:border-b"><td className="p-3 sm:p-4 font-mono text-[10px] sm:text-xs">{exp.date}</td><td className="p-3 sm:p-4 font-semibold">{exp.title}</td><td className="p-3 sm:p-4 font-bold text-rose-500 print:text-black">{exp.amount}</td><td className="p-3 sm:p-4 text-center print:hidden"><button onClick={() => deleteExpense(exp.id)} className="text-rose-600 w-11 h-11 inline-flex items-center justify-center rounded-xl hover:bg-rose-50">🗑️</button></td></tr>))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
