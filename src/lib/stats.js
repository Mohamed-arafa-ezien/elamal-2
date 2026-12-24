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
