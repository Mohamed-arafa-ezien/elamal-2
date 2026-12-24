import React from 'react';

export default function FeesTab({
  settings, isDarkMode, children, downloadCSV, calculateTotalDueFee, hasPermission, handlePaymentUpdate, sendWhatsApp,
}) {
  return (
    <div className="space-y-6">
      <div className="hidden print:block text-center mb-6 border-b-2 border-slate-800 pb-4">
        <h1 className="text-2xl font-bold">{settings.name} - تقرير الرسوم</h1>
        <p className="text-sm text-slate-500">تاريخ الطباعة: {new Date().toLocaleDateString('ar-EG')}</p>
      </div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:hidden">
        <h2 className="text-xl font-bold">تحصيل الرسوم</h2>
        <div className="flex gap-2 w-full md:w-auto">
          <button onClick={() => downloadCSV(children.map(c => ({ 'اسم الطفل': c.name, 'المستحق': calculateTotalDueFee(c), 'المدفوع': c.paidFee, 'المتبقي': calculateTotalDueFee(c) - c.paidFee })), 'تقرير_الرسوم', ['اسم الطفل', 'المستحق', 'المدفوع', 'المتبقي'])} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-md flex-1 md:flex-none">📊 تصدير</button>
          <button onClick={() => window.print()} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-md flex-1 md:flex-none">🖨️ طباعة</button>
        </div>
      </div>
      {children.length === 0 && (
        <div className={`p-10 rounded-3xl border border-dashed text-center print:hidden ${isDarkMode ? 'border-slate-600 text-slate-400' : 'border-indigo-200 text-slate-500'}`}>
          <p className="text-4xl mb-2">💳</p><p className="font-bold">لسه ما فيش أطفال</p>
          <p className="text-sm mt-1">أضف الأطفال الأول من قسم الأطفال، وبعدين حصّل الرسوم من هنا.</p>
        </div>
      )}
      <div className="space-y-3 md:hidden print:hidden">
        {children.map(child => {
          const totalDue = calculateTotalDueFee(child);
          const balance = totalDue - (Number(child.paidFee) || 0);
          return (
            <div key={child.id} className={`p-4 rounded-3xl border shadow-soft ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-indigo-100'}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-extrabold truncate">{child.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">القسط {child.monthlyFee} • المستحق {totalDue} • المدفوع {child.paidFee} ج.م</p>
                </div>
                <span className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-extrabold ${balance <= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>{balance <= 0 ? 'مخالص ✔️' : `متبقي ${balance} ج.م`}</span>
              </div>
              {hasPermission('collectFees') && balance > 0 && (
                <div className="flex gap-2 mt-3">
                  <button onClick={() => { const pay = prompt(`مبلغ التحصيل لـ ${child.name}:`); if (pay) handlePaymentUpdate(child.id, pay); }} className="flex-1 min-h-[48px] rounded-2xl bg-indigo-600 text-white text-sm font-extrabold shadow-soft">تحصيل 💳</button>
                  <button onClick={() => sendWhatsApp(child, balance)} className="flex-1 min-h-[48px] rounded-2xl bg-green-500 text-white text-sm font-extrabold shadow-soft">واتساب 💬</button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className={`hidden md:block print:block rounded-3xl border shadow-sm print:border-0 print:shadow-none ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
        <div className="overflow-x-auto print:overflow-visible">
          <table className="w-full text-right border-collapse min-w-[600px]">
            <thead><tr className={`text-xs ${isDarkMode ? 'bg-slate-700' : 'bg-slate-100'}`}><th className="p-3 sm:p-4 font-bold">اسم الطفل</th><th className="p-3 sm:p-4 font-bold">القسط</th><th className="p-3 sm:p-4 font-bold">المستحق</th><th className="p-3 sm:p-4 font-bold">المدفوع</th><th className="p-3 sm:p-4 font-bold">المتبقي</th>{hasPermission('collectFees') && <th className="p-3 sm:p-4 font-bold text-center print:hidden">إجراءات</th>}</tr></thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {children.map(child => {
                const totalDue = calculateTotalDueFee(child);
                const balance = totalDue - (Number(child.paidFee) || 0);
                return (
                  <tr key={child.id} className={`transition print:border-b ${isDarkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-50'}`}>
                    <td className="p-3 sm:p-4 font-semibold">{child.name}</td><td className="p-3 sm:p-4 font-bold">{child.monthlyFee}</td><td className="p-3 sm:p-4 font-bold text-indigo-500">{totalDue}</td><td className="p-3 sm:p-4 font-bold text-emerald-500">{child.paidFee}</td>
                    <td className="p-3 sm:p-4"><span className={`px-2 py-1 rounded-full text-[10px] sm:text-xs font-bold ${balance <= 0 ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600'}`}>{balance <= 0 ? 'مخالص ✔️' : `${balance} متبقي`}</span></td>
                    {hasPermission('collectFees') && (
                      <td className="p-3 sm:p-4 text-center print:hidden space-x-1 sm:space-x-2 space-x-reverse whitespace-nowrap">
                        {balance > 0 ? (<><button onClick={() => { const pay = prompt(`مبلغ التحصيل لـ ${child.name}:`); if (pay) handlePaymentUpdate(child.id, pay); }} className="bg-indigo-600 text-white px-2 sm:px-3 py-1.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold">تحصيل 💳</button><button onClick={() => sendWhatsApp(child, balance)} className="bg-green-500 text-white px-2 sm:px-3 py-1.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold">واتساب 💬</button></>) : (<span className="text-xs text-slate-400">لا يوجد</span>)}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
