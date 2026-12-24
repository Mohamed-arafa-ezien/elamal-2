import React, { useState } from 'react';

const currentMonth = () => new Date().toISOString().slice(0, 7);
const today = () => new Date().toISOString().split('T')[0];

const EMPTY_FORM = { name: '', jobTitle: '', phone: '', monthlySalary: '', hireDate: '', notes: '', active: true };

export default function StaffTab({
  isDarkMode,
  staff,
  salaryPayments,
  onSaveStaff,
  onDeleteStaff,
  onPaySalary,
  onDeleteSalaryPayment,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [payingStaff, setPayingStaff] = useState(null);
  const [payMonth, setPayMonth] = useState(currentMonth());
  const [payAmount, setPayAmount] = useState('');
  const [payDate, setPayDate] = useState(today());

  const cardClass = `p-4 sm:p-6 rounded-3xl border shadow-sm ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`;
  const inputClass = `min-h-[44px] px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`;

  const activeStaff = staff.filter((s) => s.active !== false);
  const totalMonthlySalaries = activeStaff.reduce((sum, s) => sum + (Number(s.monthlySalary) || 0), 0);
  const paidThisMonth = salaryPayments
    .filter((p) => p.month === currentMonth())
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  const visibleStaff = staff.filter((s) =>
    (s.name || '').includes(searchQuery) || (s.jobTitle || '').includes(searchQuery) || (s.phone || '').includes(searchQuery)
  );

  const sortedPayments = [...salaryPayments].sort((a, b) =>
    String(b.date || '').localeCompare(String(a.date || '')) || String(b.month || '').localeCompare(String(a.month || ''))
  );

  const resetForm = () => { setForm(EMPTY_FORM); setEditingId(null); };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSaveStaff({
      id: editingId || undefined,
      name: form.name.trim(),
      jobTitle: form.jobTitle.trim(),
      phone: form.phone.trim(),
      monthlySalary: Number(form.monthlySalary) || 0,
      hireDate: form.hireDate || '',
      notes: form.notes.trim(),
      active: form.active !== false,
    });
    resetForm();
  };

  const startEdit = (member) => {
    setEditingId(member.id);
    setForm({
      name: member.name || '',
      jobTitle: member.jobTitle || '',
      phone: member.phone || '',
      monthlySalary: member.monthlySalary ?? '',
      hireDate: member.hireDate || '',
      notes: member.notes || '',
      active: member.active !== false,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openPayForm = (member) => {
    setPayingStaff(member);
    setPayMonth(currentMonth());
    setPayAmount(member.monthlySalary ?? '');
    setPayDate(today());
  };

  const handlePaySubmit = (e) => {
    e.preventDefault();
    if (!payingStaff) return;
    const done = onPaySalary({
      staff: payingStaff,
      month: payMonth,
      amount: Number(payAmount) || 0,
      date: payDate || today(),
    });
    if (done) setPayingStaff(null);
  };

  const alreadyPaidThisMonth = (member) =>
    salaryPayments.some((p) => String(p.staffId) === String(member.id) && p.month === currentMonth());

  return (
    <div className="space-y-6 print:hidden">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold">الموظفون والرواتب</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">بيانات فريق العمل وصرف الرواتب الشهرية، وبتتسجل تلقائيًا في المصروفات.</p>
        </div>
        <input
          type="text"
          placeholder="🔍 ابحث بالاسم أو الوظيفة أو التليفون..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className={`${inputClass} sm:w-72`}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className={cardClass}>
          <span className="text-2xl">👥</span>
          <span className="block text-xl sm:text-2xl font-black text-indigo-800 mt-1">{activeStaff.length}</span>
          <span className="block text-xs font-bold text-slate-500 mt-0.5">عدد الموظفين الحاليين</span>
        </div>
        <div className={cardClass}>
          <span className="text-2xl">💼</span>
          <span className="block text-xl sm:text-2xl font-black text-indigo-800 mt-1">{totalMonthlySalaries} ج.م</span>
          <span className="block text-xs font-bold text-slate-500 mt-0.5">إجمالي الرواتب الشهرية</span>
        </div>
        <div className={cardClass}>
          <span className="text-2xl">✅</span>
          <span className="block text-xl sm:text-2xl font-black text-emerald-600 mt-1">{paidThisMonth} ج.م</span>
          <span className="block text-xs font-bold text-slate-500 mt-0.5">ما تم صرفه هذا الشهر</span>
        </div>
      </div>

      <div className={cardClass}>
        <h3 className="font-extrabold mb-4">{editingId ? '✏️ تعديل بيانات موظف' : '➕ إضافة موظف جديد'}</h3>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="الاسم الكامل..." className={inputClass} required />
          <input type="text" value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} placeholder="المسمى الوظيفي (معلمة، مشرفة...)" className={inputClass} />
          <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="رقم التليفون..." className={inputClass} />
          <input type="number" min="0" value={form.monthlySalary} onChange={(e) => setForm({ ...form, monthlySalary: e.target.value })} placeholder="الراتب الشهري (جنيه)..." className={inputClass} required />
          <label className="flex flex-col gap-1 text-xs font-bold text-slate-500">
            تاريخ التعيين
            <input type="date" value={form.hireDate} onChange={(e) => setForm({ ...form, hireDate: e.target.value })} className={inputClass} />
          </label>
          <input type="text" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="ملاحظات..." className={inputClass} />
          <label className="flex items-center gap-3 min-h-[44px] text-sm font-bold cursor-pointer">
            <input type="checkbox" checked={form.active !== false} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="w-5 h-5 accent-emerald-600" />
            موظف حالي (على رأس العمل)
          </label>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-2">
            <button type="submit" className="flex-1 min-h-[48px] bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold px-4 rounded-2xl text-sm shadow-soft transition">
              {editingId ? 'حفظ التعديلات' : 'إضافة موظف ➕'}
            </button>
            {editingId && (
              <button type="button" onClick={resetForm} className="min-h-[48px] px-5 rounded-2xl bg-slate-100 text-slate-600 text-sm font-extrabold">
                إلغاء
              </button>
            )}
          </div>
        </form>
      </div>

      {payingStaff && (
        <div className={`p-4 sm:p-6 rounded-3xl border-2 shadow-soft ${isDarkMode ? 'bg-slate-800 border-amber-500/50' : 'bg-amber-50 border-amber-200'}`}>
          <h3 className="font-extrabold mb-4">💸 صرف راتب: {payingStaff.name}</h3>
          <form onSubmit={handlePaySubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex flex-col gap-1 text-xs font-bold text-slate-500">
              شهر الراتب
              <input type="month" value={payMonth} onChange={(e) => setPayMonth(e.target.value)} className={inputClass} required />
            </label>
            <label className="flex flex-col gap-1 text-xs font-bold text-slate-500">
              المبلغ (جنيه)
              <input type="number" min="0" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className={inputClass} required />
            </label>
            <label className="flex flex-col gap-1 text-xs font-bold text-slate-500">
              تاريخ الصرف
              <input type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} className={inputClass} required />
            </label>
            <div className="flex gap-2 sm:col-span-3">
              <button type="submit" className="flex-1 min-h-[48px] bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-4 rounded-2xl text-sm shadow-soft transition">
                تأكيد صرف الراتب ✅
              </button>
              <button type="button" onClick={() => setPayingStaff(null)} className="min-h-[48px] px-5 rounded-2xl bg-white border border-slate-200 text-slate-600 text-sm font-extrabold">
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}

      {staff.length === 0 ? (
        <div className={`p-10 rounded-3xl border border-dashed text-center ${isDarkMode ? 'border-slate-600 text-slate-400' : 'border-indigo-200 text-slate-500'}`}>
          <p className="text-4xl mb-2">👥</p>
          <p className="font-bold">لسه ما فيش موظفين</p>
          <p className="text-sm mt-1">أضف أول موظف من النموذج اللي فوق، وبعدين اصرف له راتبه كل شهر من هنا.</p>
        </div>
      ) : visibleStaff.length === 0 ? (
        <div className={`p-10 rounded-3xl border border-dashed text-center ${isDarkMode ? 'border-slate-600 text-slate-400' : 'border-indigo-200 text-slate-500'}`}>
          <p className="text-4xl mb-2">🔍</p>
          <p className="font-bold">مفيش نتائج مطابقة للبحث</p>
        </div>
      ) : (
        <>
          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {visibleStaff.map((member) => (
              <div key={member.id} className={cardClass}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-extrabold">{member.name}</h3>
                    <p className="text-slate-400 text-xs mt-1">{member.jobTitle || 'بدون مسمى وظيفي'}{member.phone ? ` • ${member.phone}` : ''}</p>
                  </div>
                  <span className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold ${member.active === false ? 'bg-slate-100 text-slate-500' : 'bg-emerald-100 text-emerald-700'}`}>
                    {member.active === false ? 'سابق' : 'حالي'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  <span className="bg-indigo-50 text-indigo-800 px-2.5 py-1 rounded-full text-[11px] font-bold">الراتب {Number(member.monthlySalary) || 0} ج.م</span>
                  {alreadyPaidThisMonth(member) && <span className="bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-full text-[11px] font-bold">✅ اتصرف راتب الشهر ده</span>}
                  {member.hireDate && <span className="bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full text-[11px] font-bold">من {member.hireDate}</span>}
                </div>
                {member.notes && <p className="text-xs text-slate-500 mt-2">{member.notes}</p>}
                <div className="flex gap-2 mt-4">
                  <button onClick={() => openPayForm(member)} className="flex-1 min-h-[44px] rounded-2xl bg-emerald-600 text-white text-sm font-extrabold">💸 صرف راتب</button>
                  <button onClick={() => startEdit(member)} className="flex-1 min-h-[44px] rounded-2xl bg-indigo-50 text-indigo-800 text-sm font-extrabold">✏️ تعديل</button>
                  <button onClick={() => onDeleteStaff(member.id)} className="min-h-[44px] px-4 rounded-2xl bg-rose-50 text-rose-700 text-sm font-extrabold" aria-label="حذف الموظف">🗑️</button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop table */}
          <div className={`hidden md:block rounded-3xl border shadow-sm overflow-hidden ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
            <table className="w-full text-right">
              <thead>
                <tr className={`text-xs ${isDarkMode ? 'bg-slate-700' : 'bg-slate-100'}`}>
                  <th className="p-4 font-bold">الاسم</th>
                  <th className="p-4 font-bold">الوظيفة</th>
                  <th className="p-4 font-bold">التليفون</th>
                  <th className="p-4 font-bold">الراتب الشهري</th>
                  <th className="p-4 font-bold">تاريخ التعيين</th>
                  <th className="p-4 font-bold">الحالة</th>
                  <th className="p-4 font-bold text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {visibleStaff.map((member) => (
                  <tr key={member.id} className={`border-t ${isDarkMode ? 'border-slate-700' : 'border-slate-100'}`}>
                    <td className="p-4 font-extrabold">
                      {member.name}
                      {alreadyPaidThisMonth(member) && <span className="block text-[11px] text-emerald-600 font-bold mt-0.5">✅ اتصرف راتب الشهر ده</span>}
                    </td>
                    <td className="p-4">{member.jobTitle || '-'}</td>
                    <td className="p-4">{member.phone || '-'}</td>
                    <td className="p-4 font-bold text-indigo-700">{Number(member.monthlySalary) || 0} ج.م</td>
                    <td className="p-4">{member.hireDate || '-'}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${member.active === false ? 'bg-slate-100 text-slate-500' : 'bg-emerald-100 text-emerald-700'}`}>
                        {member.active === false ? 'سابق' : 'حالي'}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => openPayForm(member)} className="min-h-[44px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-extrabold">💸 صرف راتب</button>
                        <button onClick={() => startEdit(member)} className="text-indigo-600 hover:bg-indigo-50 w-11 h-11 inline-flex items-center justify-center rounded-xl" title="تعديل">✏️</button>
                        <button onClick={() => onDeleteStaff(member.id)} className="text-rose-600 hover:bg-rose-50 w-11 h-11 inline-flex items-center justify-center rounded-xl" title="حذف">🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <div className={cardClass}>
        <h3 className="font-extrabold mb-4">🧾 سجل صرف الرواتب</h3>
        {sortedPayments.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-6">لسه ما اتصرفش أي راتب. أول صرف هيظهر هنا.</p>
        ) : (
          <div className="space-y-2">
            {sortedPayments.map((payment) => (
              <div key={payment.id} className={`flex items-center justify-between gap-3 p-3 rounded-2xl border ${isDarkMode ? 'border-slate-700' : 'border-slate-100'}`}>
                <div className="min-w-0">
                  <p className="font-extrabold text-sm truncate">{payment.staffName}</p>
                  <p className="text-[11px] text-slate-400 font-bold mt-0.5">راتب شهر {payment.month} • اتصرف {payment.date}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-black text-emerald-600">{Number(payment.amount) || 0} ج.م</span>
                  <button onClick={() => onDeleteSalaryPayment(payment)} className="text-rose-600 hover:bg-rose-50 w-11 h-11 flex items-center justify-center rounded-xl" title="حذف عملية الصرف" aria-label="حذف عملية الصرف">🗑️</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
