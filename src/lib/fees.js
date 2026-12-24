// Total fees due for a child: monthly fee × months since joining
// (the joining month counts as a full month).
export function calculateTotalDueFee(child) {
  if (!child.joinDate || !child.monthlyFee) return Number(child.monthlyFee) || 0;
  const join = new Date(child.joinDate);
  const today = new Date();
  let months = (today.getFullYear() - join.getFullYear()) * 12 + (today.getMonth() - join.getMonth());
  if (today.getDate() >= join.getDate()) months += 1;
  months = Math.max(1, months);
  return months * Number(child.monthlyFee);
}
