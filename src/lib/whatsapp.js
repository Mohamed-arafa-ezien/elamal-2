// Normalize an Egyptian phone number for wa.me links
// (010xxxxxxxx → 2010xxxxxxxx).
export function cleanEgyptPhone(phone) {
  let cleanPhone = String(phone).replace(/\D/g, '');
  if (cleanPhone.startsWith('00')) cleanPhone = cleanPhone.substring(2);
  if (cleanPhone.startsWith('0')) cleanPhone = '20' + cleanPhone.substring(1);
  else if (cleanPhone.startsWith('1') && cleanPhone.length === 10) cleanPhone = '20' + cleanPhone;
  return cleanPhone;
}
