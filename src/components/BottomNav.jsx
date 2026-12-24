import React, { useState } from 'react';
import {
  LayoutDashboard, Baby, ClipboardCheck, Wallet, LayoutGrid,
  School, ReceiptText, FileBarChart, CalendarDays, MonitorPlay,
  ShieldCheck, Settings, X, Users, NotebookPen,
} from 'lucide-react';

// Mobile bottom navigation: the four everyday sections up front, everything
// else behind "المزيد". Desktop keeps the sidebar.
const PRIMARY = [
  { tab: 'dashboard', label: 'الرئيسية', icon: LayoutDashboard, permission: 'viewDashboard' },
  { tab: 'children', label: 'الأطفال', icon: Baby, permission: 'viewChildren' },
  { tab: 'attendance', label: 'الحضور', icon: ClipboardCheck, permission: 'manageAttendance' },
  { tab: 'fees', label: 'الرسوم', icon: Wallet, permission: 'viewFees' },
];

const ALL = [
  ...PRIMARY,
  { tab: 'dailyReports', label: 'التقرير اليومي', icon: NotebookPen, permission: 'dailyReports' },
  { tab: 'classrooms', label: 'الفصول الدراسية', icon: School, permission: 'manageClassrooms' },
  { tab: 'accounting', label: 'الإيرادات والمصروفات', icon: ReceiptText, permission: 'viewAccounting' },
  { tab: 'reports', label: 'التقارير الشاملة', icon: FileBarChart, permission: 'viewReports' },
  { tab: 'staff', label: 'الموظفون والرواتب', icon: Users, permission: 'staff' },
  { tab: 'activities', label: 'الأنشطة اليومية', icon: CalendarDays, permission: 'manageActivities' },
  { tab: 'videos', label: 'الفيديوهات التعليمية', icon: MonitorPlay, permission: 'manageVideos' },
  { tab: 'permissions', label: 'الصلاحيات والمستخدمين', icon: ShieldCheck, permission: 'manageUsers' },
  { tab: 'settings', label: 'إعدادات المؤسسة', icon: Settings, permission: 'manageSettings' },
];

export default function BottomNav({ isDarkMode, activeTab, setActiveTab, hasPermission }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const primary = PRIMARY.filter((item) => hasPermission(item.permission));
  const all = ALL.filter((item) => hasPermission(item.permission));
  const primaryTabs = new Set(primary.map((item) => item.tab));
  const moreActive = !primaryTabs.has(activeTab);

  const go = (tab) => { setActiveTab(tab); setMoreOpen(false); window.scrollTo({ top: 0 }); };

  return (
    <>
      {moreOpen && (
        <div className="fixed inset-0 z-40 bg-black/45 md:hidden print:hidden" onClick={() => setMoreOpen(false)}>
          <div
            className={`absolute bottom-0 inset-x-0 rounded-t-3xl p-5 pb-24 shadow-lift ${isDarkMode ? 'bg-slate-800 text-slate-100' : 'bg-white text-slate-800'}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold">كل الأقسام</h3>
              <button onClick={() => setMoreOpen(false)} aria-label="إغلاق" className="w-10 h-10 flex items-center justify-center rounded-full bg-slate-100 text-slate-600">
                <X size={20} />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {all.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.tab;
                return (
                  <button
                    key={item.tab}
                    onClick={() => go(item.tab)}
                    className={`flex flex-col items-center gap-2 rounded-2xl px-2 py-4 text-xs font-bold transition ${active ? 'bg-indigo-600 text-white shadow-soft' : isDarkMode ? 'bg-slate-700 text-slate-200' : 'bg-indigo-50 text-indigo-800'}`}
                  >
                    <Icon size={24} />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <nav className={`fixed bottom-0 inset-x-0 z-50 md:hidden print:hidden border-t shadow-[0_-4px_20px_rgba(6,61,52,0.10)] safe-bottom ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-indigo-100'}`}>
        <div className="flex">
          {primary.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.tab;
            return (
              <button
                key={item.tab}
                onClick={() => go(item.tab)}
                className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-2 min-h-[60px] text-[11px] font-bold transition ${active ? 'text-indigo-700' : 'text-slate-400'}`}
              >
                <span className={`px-4 py-1 rounded-full transition ${active ? 'bg-indigo-100' : ''}`}>
                  <Icon size={22} />
                </span>
                {item.label}
              </button>
            );
          })}
          <button
            onClick={() => setMoreOpen(true)}
            className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-2 min-h-[60px] text-[11px] font-bold transition ${moreActive ? 'text-indigo-700' : 'text-slate-400'}`}
          >
            <span className={`px-4 py-1 rounded-full transition ${moreActive ? 'bg-indigo-100' : ''}`}>
              <LayoutGrid size={22} />
            </span>
            المزيد
          </button>
        </div>
      </nav>
    </>
  );
}
