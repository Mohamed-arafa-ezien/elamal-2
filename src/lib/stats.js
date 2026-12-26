import { calculateTotalDueFee } from './fees.js';

// Pure derived figures for the dashboard / accounting / reports tabs.
// Extracted from App.jsx unchanged.

export function financeTotals(children, revenues, expenses) {
  const totalPaidRevenue = revenues.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const totalDueFeesAll = children.reduce((sum, c) => sum + calculateTotalDueFee(c), 0);
  const totalReceivableBalance = totalDueFeesAll - totalPaidRevenue;
  const netIncome = totalPaidRevenue - totalExpenses;
  return { totalPaidRevenue, totalExpenses, totalDueFeesAll, totalReceivableBalance, netIncome };
}

export function attendanceSummary(children) {
  const presentCount = children.filter(c => c.status === 'present').length;
  const absentCount = children.filter(c => c.status === 'absent').length;
  const attendancePercentage = children.length === 0 ? 0 : Math.round((presentCount / children.length) * 100);
  return { presentCount, absentCount, attendancePercentage };
}

// Children with money still owed, using the same fee calculation as the
// fees tab (total due since joining minus what was paid).
export function overdueFees(children) {
  const overdueChildren = children
    .map((child) => ({ child, remaining: calculateTotalDueFee(child) - (Number(child.paidFee) || 0) }))
    .filter((entry) => entry.remaining > 0)
    .sort((a, b) => b.remaining - a.remaining);
  const overdueTotal = overdueChildren.reduce((sum, entry) => sum + entry.remaining, 0);
  return { overdueChildren, overdueTotal };
}

// Monthly attendance summary per child for the reports tab.
export function monthlyAttendance(children, attendanceLogs, reportClassroom, reportMonth) {
  return children
    .filter((child) => reportClassroom === 'all' || child.classroom === reportClassroom)
    .map((child) => {
      const logs = attendanceLogs.filter((log) => String(log.childId) === String(child.id) && String(log.date || '').startsWith(reportMonth));
      const present = logs.filter((log) => log.status === 'present').length;
      const absent = logs.filter((log) => log.status === 'absent').length;
      const total = present + absent;
      return { child, present, absent, total, percentage: total === 0 ? null : Math.round((present / total) * 100) };
    });
}

export function filterReportData({ attendanceLogs, revenues, expenses, children, reportFromDate, reportToDate, reportChildId, reportClassroom }) {
  const filteredLogs = attendanceLogs.filter(log => {
      const matchFrom = !reportFromDate || log.date >= reportFromDate;
      const matchTo = !reportToDate || log.date <= reportToDate;
      const matchChild = reportChildId === 'all' || String(log.childId) === String(reportChildId);
      const childInfo = children.find(c => String(c.id) === String(log.childId));
      const matchClassroom = reportClassroom === 'all' || childInfo?.classroom === reportClassroom;
      return matchFrom && matchTo && matchChild && matchClassroom;
    }).sort((a, b) => new Date(b.date) - new Date(a.date));

  const filteredRevenues = revenues.filter(rev => {
    const matchFrom = !reportFromDate || rev.date >= reportFromDate;
    const matchTo = !reportToDate || rev.date <= reportToDate;
    return matchFrom && matchTo;
  });

  const filteredExpenses = expenses.filter(exp => {
    const matchFrom = !reportFromDate || exp.date >= reportFromDate;
    const matchTo = !reportToDate || exp.date <= reportToDate;
    return matchFrom && matchTo;
  });

  const filteredTotalRevenue = filteredRevenues.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const filteredTotalExpenses = filteredExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const filteredNetIncome = filteredTotalRevenue - filteredTotalExpenses;

  return { filteredLogs, filteredRevenues, filteredExpenses, filteredTotalRevenue, filteredTotalExpenses, filteredNetIncome };
}

// Attendance indicators for the selected month: overall rate, per-classroom
// rates, weekday pattern, best attenders and frequent-absence alerts.
export function attendanceIndicators(monthlyRows, attendanceLogs, children, reportClassroom, reportMonth) {
  const totalPresent = monthlyRows.reduce((s, r) => s + r.present, 0);
  const totalAbsent = monthlyRows.reduce((s, r) => s + r.absent, 0);
  const total = totalPresent + totalAbsent;
  const overallPercentage = total === 0 ? null : Math.round((totalPresent / total) * 100);

  const monthLogs = attendanceLogs.filter((log) => {
    if (!String(log.date || '').startsWith(reportMonth)) return false;
    if (reportClassroom === 'all') return true;
    const child = children.find((c) => String(c.id) === String(log.childId));
    return child?.classroom === reportClassroom;
  });
  const recordedDays = new Set(monthLogs.map((l) => l.date)).size;
  const avgPresentPerDay = recordedDays === 0 ? null : Math.round((totalPresent / recordedDays) * 10) / 10;

  const byClassroom = {};
  monthlyRows.forEach((row) => {
    const cls = row.child.classroom || 'بدون فصل';
    if (!byClassroom[cls]) byClassroom[cls] = { classroom: cls, childrenCount: 0, present: 0, absent: 0 };
    byClassroom[cls].childrenCount += 1;
    byClassroom[cls].present += row.present;
    byClassroom[cls].absent += row.absent;
  });
  const classroomRows = Object.values(byClassroom).map((r) => {
    const t = r.present + r.absent;
    return { ...r, percentage: t === 0 ? null : Math.round((r.present / t) * 100) };
  }).sort((a, b) => (b.percentage ?? -1) - (a.percentage ?? -1));

  const weekdayNames = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const byWeekday = weekdayNames.map((name) => ({ name, present: 0, absent: 0 }));
  monthLogs.forEach((log) => {
    const day = new Date(`${log.date}T00:00:00`).getDay();
    if (Number.isNaN(day)) return;
    if (log.status === 'present') byWeekday[day].present += 1;
    else if (log.status === 'absent') byWeekday[day].absent += 1;
  });
  const weekdayRows = byWeekday.map((r) => {
    const t = r.present + r.absent;
    return { ...r, percentage: t === 0 ? null : Math.round((r.present / t) * 100) };
  }).filter((r) => r.present + r.absent > 0);

  const withRecords = monthlyRows.filter((r) => r.total > 0);
  const bestAttenders = [...withRecords].sort((a, b) => b.percentage - a.percentage || b.present - a.present).slice(0, 5);
  const frequentAbsence = withRecords
    .filter((r) => r.percentage < 75 || r.absent >= 5)
    .sort((a, b) => a.percentage - b.percentage);

  return { totalPresent, totalAbsent, overallPercentage, recordedDays, avgPresentPerDay, classroomRows, weekdayRows, bestAttenders, frequentAbsence };
}

// Day-by-day attendance grid for the selected month: one row per child,
// one column per day of the month, marked present / absent / not recorded.
export function monthlyAttendanceGrid(children, attendanceLogs, reportClassroom, reportMonth) {
  const [year, month] = String(reportMonth).split('-').map(Number);
  const daysInMonth = year && month ? new Date(year, month, 0).getDate() : 31;
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const rows = children
    .filter((child) => reportClassroom === 'all' || child.classroom === reportClassroom)
    .map((child) => {
      const marks = {};
      attendanceLogs
        .filter((log) => String(log.childId) === String(child.id) && String(log.date || '').startsWith(reportMonth))
        .forEach((log) => {
          const day = Number(String(log.date).slice(8, 10));
          if (day >= 1 && day <= daysInMonth) marks[day] = log.status;
        });
      const present = Object.values(marks).filter((s) => s === 'present').length;
      const absent = Object.values(marks).filter((s) => s === 'absent').length;
      const total = present + absent;
      return { child, marks, present, absent, percentage: total === 0 ? null : Math.round((present / total) * 100) };
    });
  return { days, rows };
}
