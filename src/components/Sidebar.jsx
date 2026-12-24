import React from 'react';
import {
  LayoutDashboard, Baby, School, ClipboardCheck, Wallet, ReceiptText,
  FileBarChart, CalendarDays, MonitorPlay, ShieldCheck, Settings, Users, NotebookPen,
} from 'lucide-react';

// Desktop sidebar. On phones the BottomNav takes over.
const ITEMS = [
  { tab: 'dashboard', label: 'لوحة التحكم', icon: LayoutDashboard, permission: 'viewDashboard' },
  { tab: 'children', label: 'الأطفال والطلاب', icon: Baby, permission: 'viewChildren' },
  { tab: 'classrooms', label: 'الفصول الدراسية', icon: School, permission: 'manageClassrooms' },
  { tab: 'attendance', label: 'سجل الحضور', icon: ClipboardCheck, permission: 'manageAttendance' },
  { tab: 'dailyReports', label: 'التقرير اليومي', icon: NotebookPen, permission: 'dailyReports' },
  { tab: 'fees', label: 'الرسوم والتحصيل', icon: Wallet, permission: 'viewFees' },
  { tab: 'accounting', label: 'الإيرادات والمصروفات', icon: ReceiptText, permission: 'viewAccounting' },
  { tab: 'reports', label: 'التقارير الشاملة', icon: FileBarChart, permission: 'viewReports' },
  { tab: 'staff', label: 'الموظفون والرواتب', icon: Users, permission: 'staff' },
  { tab: 'activities', label: 'الأنشطة اليومية', icon: CalendarDays, permission: 'manageActivities' },
  { tab: 'videos', label: 'الفيديوهات التعليمية', icon: MonitorPlay, permission: 'manageVideos' },
  { tab: 'permissions', label: 'إدارة الصلاحيات والمستخدمين', icon: ShieldCheck, permission: 'manageUsers' },
  { tab: 'settings', label: 'إعدادات المؤسسة', icon: Settings, permission: 'manageSettings' },
];

export default function Sidebar({
  isDarkMode,
  activeTab,
  setActiveTab,
  hasPermission,
}) {
  return (
    <aside className={`hidden md:block w-64 shrink-0 rounded-3xl p-3 border shadow-soft h-fit sticky top-[84px] print:hidden ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-indigo-100'}`}>
      <nav className="space-y-1 flex flex-col">
        {ITEMS.filter((item) => hasPermission(item.permission)).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.tab;
          return (
            <button
              key={item.tab}
              onClick={() => setActiveTab(item.tab)}
              className={`w-full flex items-center gap-3 text-right px-4 py-3 rounded-2xl text-sm font-bold transition ${active ? 'bg-indigo-600 text-white shadow-soft' : isDarkMode ? 'text-slate-300 hover:bg-slate-700' : 'text-slate-600 hover:bg-indigo-50 hover:text-indigo-800'}`}
            >
              <Icon size={20} className="shrink-0" />
              {item.label}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
