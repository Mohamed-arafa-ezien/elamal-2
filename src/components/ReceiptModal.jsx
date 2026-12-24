import React from 'react';

export default function ReceiptModal({
  settings,
  receiptData,
  printReceipt,
  onClose,
}) {
  return (
  <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 print:hidden">
    <div className="bg-white text-slate-900 rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl animate-slide-up">
      <div className="p-6 sm:p-8">
        <div className="text-center border-b-2 border-dashed border-slate-300 pb-4 mb-4 flex flex-col items-center">
          {settings.logo && <img src={settings.logo} alt="Logo" className="w-16 h-16 sm:w-20 sm:h-20 object-contain mb-2" />}
          <h2 className="text-xl sm:text-2xl font-black text-indigo-900">{settings.name}</h2>
          <p className="text-[10px] sm:text-xs text-slate-500 font-bold mt-1">إيصال استلام نقدية</p>
        </div>
        <div className="space-y-3 text-xs sm:text-sm">
          <div className="flex justify-between border-b pb-2"><span>اسم الطالب:</span><span className="font-bold">{receiptData.childName}</span></div>
          <div className="flex justify-between border-b pb-2"><span>التاريخ:</span><span className="font-bold">{receiptData.date}</span></div>
          <div className="flex justify-between border-b pb-2 bg-emerald-50 p-2 rounded"><span className="text-emerald-700 font-bold">المبلغ المدفوع:</span><span className="font-black text-emerald-700">{receiptData.amountPaid} ج.م</span></div>
          <div className="flex justify-between border-b pb-2"><span>المتبقي:</span><span className="font-bold text-rose-600">{receiptData.remaining} ج.م</span></div>
        </div>
        <div className="text-center mt-8 pt-4 border-t-2 border-dashed border-slate-300"><p className="text-[10px] sm:text-xs text-slate-400">شكراً لتعاملكم معنا.</p></div>
      </div>
      <div className="bg-slate-100 p-3 sm:p-4 flex gap-2">
        <button onClick={printReceipt} className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 sm:py-2.5 rounded-xl transition shadow-md text-xs sm:text-sm">🖨️ طباعة</button>
        <button onClick={onClose} className="flex-1 bg-white text-slate-600 border border-slate-300 font-bold py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm">إغلاق</button>
      </div>
    </div>
  </div>
  );
}
