import React, { useState } from 'react';
import { SafetyAlertBadge } from './ChildSafety.jsx';

// Daily report per child: meals, sleep, mood, activity, teacher note.
// One report per child per day — saving again edits the same report.

const today = () => new Date().toISOString().split('T')[0];

const MEAL_OPTIONS = ['أكل كويس 🍽️', 'أكل شوية 🥄', 'ما أكلش 🚫'];
const SLEEP_OPTIONS = ['نام كويس 😴', 'نام شوية 💤', 'ما نامش 👀'];
const MOOD_OPTIONS = ['سعيد 😊', 'هادي 🙂', 'متضايق 😣', 'تعبان 🤒'];

const EMPTY_FORM = {
  meals: MEAL_OPTIONS[0],
  mealNotes: '',
  sleep: SLEEP_OPTIONS[0],
  sleepDuration: '',
  mood: MOOD_OPTIONS[0],
  activity: '',
  teacherNote: '',
};

export default function DailyReportsTab({
  isDarkMode,
  children,
  classrooms,
  dailyReports,
  currentUserName,
  onSaveReport,
  onDeleteReport,
  onSendWhatsApp,
}) {
  const [date, setDate] = useState(today());
  const [classroomFilter, setClassroomFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingChild, setEditingChild] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const cardClass = `p-4 sm:p-6 rounded-3xl border shadow-sm ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`;
  const inputClass = `min-h-[44px] px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`;

  const reportFor = (childId) => dailyReports.find(
    (r) => String(r.childId) === String(childId) && r.date === date
  );

  const visibleChildren = children.filter((child) =>
    (classroomFilter === 'all' || child.classroom === classroomFilter)
    && (child.name || '').includes(searchQuery)
  );
  const doneCount = visibleChildren.filter((child) => reportFor(child.id)).length;

  const openForm = (child) => {
    const existing = reportFor(child.id);
    setEditingChild(child);
    setForm(existing ? {
      meals: existing.meals || MEAL_OPTIONS[0],
      mealNotes: existing.mealNotes || '',
      sleep: existing.sleep || SLEEP_OPTIONS[0],
      sleepDuration: existing.sleepDuration || '',
      mood: existing.mood || MOOD_OPTIONS[0],
      activity: existing.activity || '',
      teacherNote: existing.teacherNote || '',
    } : EMPTY_FORM);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!editingChild) return;
    onSaveReport({
      childId: editingChild.id,
      childName: editingChild.name,
      classroom: editingChild.classroom || '',
      date,
      meals: form.meals,
      mealNotes: form.mealNotes.trim(),
      sleep: form.sleep,
      sleepDuration: form.sleepDuration.trim(),
      mood: form.mood,
      activity: form.activity.trim(),
      teacherNote: form.teacherNote.trim(),
      createdBy: currentUserName || '',
    });
    setEditingChild(null);
  };

  const optionGroup = (label, field, options) => (
    <div>
      <p className="text-sm font-extrabold mb-2">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setForm((prev) => ({ ...prev, [field]: option }))}
            className={`min-h-[44px] px-4 rounded-2xl text-sm font-extrabold transition ${form[field] === option ? 'bg-indigo-600 text-white shadow-soft' : isDarkMode ? 'bg-slate-700 text-slate-200' : 'bg-indigo-50 text-indigo-800'}`}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold">📝 التقرير اليومي</h2>
          <p className="text-sm text-slate-500 mt-1">
            {visibleChildren.length === 0
              ? 'سجّل أكل ونوم ومزاج كل طفل وابعت التقرير واتساب لولي الأمر.'
              : `اتعمل تقرير لـ ${doneCount} من ${visibleChildren.length} طفل في اليوم ده.`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 w-full md:w-auto">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`${inputClass} sm:w-auto`} aria-label="تاريخ التقرير" />
          <select value={classroomFilter} onChange={(e) => setClassroomFilter(e.target.value)} className={`${inputClass} sm:w-auto`} aria-label="الفصل">
            <option value="all">كل الفصول</option>
            {classrooms.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
          </select>
          <input type="text" placeholder="🔍 ابحث عن طفل..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className={`${inputClass} sm:w-auto`} />
        </div>
      </div>

      {visibleChildren.length === 0 && (
        <div className={`p-10 rounded-3xl border border-dashed text-center ${isDarkMode ? 'border-slate-600 text-slate-400' : 'border-indigo-200 text-slate-500'}`}>
          <p className="text-4xl mb-2">📝</p>
          <p className="font-bold">{children.length === 0 ? 'لسه ما فيش أطفال مسجلين' : 'ما فيش أطفال مطابقين للفلتر'}</p>
          <p className="text-sm mt-1">{children.length === 0 ? 'أضف الأطفال الأول من قسم الأطفال.' : 'جرّب فصل تاني أو امسح البحث.'}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {visibleChildren.map((child) => {
          const report = reportFor(child.id);
          return (
            <div key={child.id} className={cardClass}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-extrabold truncate">{child.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{child.classroom}</p>
                </div>
                <span className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-extrabold ${report ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                  {report ? 'التقرير جاهز ✔️' : 'لسه ما اتعملش'}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5 mt-3">
                <SafetyAlertBadge child={child} />
                {report && (
                  <>
                    <span className="bg-indigo-50 text-indigo-800 px-2 py-1 rounded-full text-[11px] font-bold">{report.meals}</span>
                    <span className="bg-indigo-50 text-indigo-800 px-2 py-1 rounded-full text-[11px] font-bold">{report.sleep}{report.sleepDuration ? ` (${report.sleepDuration})` : ''}</span>
                    <span className="bg-indigo-50 text-indigo-800 px-2 py-1 rounded-full text-[11px] font-bold">المزاج: {report.mood}</span>
                  </>
                )}
              </div>
              {report?.activity && <p className="text-sm mt-2">🎨 {report.activity}</p>}
              {report?.teacherNote && <p className="text-sm mt-1 text-slate-500">💬 {report.teacherNote}</p>}
              {report?.createdBy && <p className="text-xs text-slate-400 mt-1">سجلته: {report.createdBy}</p>}

              <div className="flex flex-wrap gap-2 mt-4">
                <button onClick={() => openForm(child)} className="flex-1 min-h-[48px] rounded-2xl bg-indigo-600 text-white text-sm font-extrabold shadow-soft">
                  {report ? '✏️ تعديل التقرير' : '📝 عمل التقرير'}
                </button>
                {report && (
                  <button onClick={() => onSendWhatsApp(child, report)} className="flex-1 min-h-[48px] rounded-2xl bg-green-500 text-white text-sm font-extrabold shadow-soft">
                    إرسال واتساب 💬
                  </button>
                )}
                {report && (
                  <button
                    onClick={() => { if (window.confirm(`حذف تقرير ${child.name} ليوم ${date}؟`)) onDeleteReport(report); }}
                    className="min-h-[48px] min-w-[48px] rounded-2xl bg-rose-50 text-rose-700 text-sm font-extrabold"
                    aria-label="حذف التقرير"
                  >
                    🗑️
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {editingChild && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setEditingChild(null)}>
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className={`w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-lift ${isDarkMode ? 'bg-slate-800 text-slate-100' : 'bg-white text-slate-800'}`}
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-extrabold text-lg">📝 تقرير {editingChild.name}</h3>
              <span className="text-xs text-slate-500">{date}</span>
            </div>
            <SafetyAlertBadge child={editingChild} />

            {optionGroup('🍽️ الأكل', 'meals', MEAL_OPTIONS)}
            <input type="text" value={form.mealNotes} onChange={(e) => setForm((p) => ({ ...p, mealNotes: e.target.value }))} placeholder="ملحوظة عن الأكل (اختياري)..." className={inputClass} />

            {optionGroup('😴 النوم', 'sleep', SLEEP_OPTIONS)}
            <input type="text" value={form.sleepDuration} onChange={(e) => setForm((p) => ({ ...p, sleepDuration: e.target.value }))} placeholder="نام قد إيه؟ (مثال: ساعة ونص)" className={inputClass} />

            {optionGroup('😊 المزاج', 'mood', MOOD_OPTIONS)}

            <div>
              <p className="text-sm font-extrabold mb-2">🎨 نشاط اليوم</p>
              <input type="text" value={form.activity} onChange={(e) => setForm((p) => ({ ...p, activity: e.target.value }))} placeholder="مثال: رسم وتلوين، لعب بالكرة..." className={inputClass} />
            </div>
            <div>
              <p className="text-sm font-extrabold mb-2">💬 ملحوظة المعلمة</p>
              <textarea value={form.teacherNote} onChange={(e) => setForm((p) => ({ ...p, teacherNote: e.target.value }))} placeholder="أي حاجة حلوة أو مهمة ولي الأمر يعرفها..." rows={3} className={`${inputClass} py-3`} />
            </div>

            <div className="flex gap-2 pb-2">
              <button type="submit" className="flex-1 min-h-[52px] rounded-2xl bg-indigo-600 text-white font-extrabold shadow-soft">حفظ التقرير ✔️</button>
              <button type="button" onClick={() => setEditingChild(null)} className="min-h-[52px] px-5 rounded-2xl bg-slate-200 text-slate-700 font-extrabold">إلغاء</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
