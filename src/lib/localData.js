// Local-mode (no Firebase config) initial data: read from localStorage,
// falling back to small sample data so the app can be previewed offline.
// In Firebase mode collections always start empty — sample data must
// never be seeded into Firestore.
export function loadLocalCollection(firebaseMode, key, seed) {
  if (firebaseMode) return [];
  const saved = localStorage.getItem(key);
  return saved ? JSON.parse(saved) : seed;
}

export const SEED_CHILDREN = [
  { id: 1, name: "يوسف محمد", dob: "2022-05-10", joinDate: "2026-08-01", phone: "01012345678", classroom: "فصل الزهور", status: "present", checkIn: "07:45 ص", monthlyFee: 1000, paidFee: 2000, bloodType: "O+", allergies: "لا يوجد", emergencyContact: "01000000000" },
  { id: 2, name: "مريم أحمد", dob: "2021-08-15", joinDate: "2026-09-10", phone: "01198765432", classroom: "فصل الزهور", status: "present", checkIn: "08:00 ص", monthlyFee: 1200, paidFee: 1200, bloodType: "A+", allergies: "حساسية فول", emergencyContact: "01111111111" },
  { id: 3, name: "عمر خالد", dob: "2022-02-20", joinDate: "2026-10-01", phone: "01234567890", classroom: "فصل البراعم", status: "absent", checkIn: "-", monthlyFee: 1000, paidFee: 0, bloodType: "B+", allergies: "لا يوجد", emergencyContact: "01222222222" }
];

export const SEED_REVENUES = [
  { id: 1, title: "تحصيل رسوم - يوسف محمد", amount: 1000, date: "2026-08-01" },
  { id: 2, title: "تحصيل رسوم - مريم أحمد", amount: 1200, date: "2026-09-10" }
];

export const SEED_EXPENSES = [
  { id: 1, title: "أجور ورواتب المعلمات", amount: 1500, category: "أجور ورواتب", date: "2026-10-01" },
  { id: 2, title: "مستلزمات وأدوات تلوين", amount: 200, category: "مستلزمات تعليمية", date: "2026-10-05" }
];

export const SEED_CLASSROOMS = [
  { id: 1, name: "فصل البراعم", supervisor: "أستاذة فاطمة", ageGroup: "سنة إلى سنتين" },
  { id: 2, name: "فصل الزهور", supervisor: "أستاذة سارة", ageGroup: "سنتان إلى 3 سنوات" }
];

export const SEED_VIDEOS = [{ id: 1, title: "تعليم الحروف العربية للأطفال", url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", category: "تعليمي" }];

export const SEED_ACTIVITIES = [{ id: 1, title: "نشاط الرسم والتلوين", category: "إنجاز", classroom: "فصل الزهور", time: "09:00 صباحاً" }];

export function seedAttendanceLogs() {
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  return [
    { id: 1, childId: 1, date: today, status: 'present', checkIn: '07:45 ص' },
    { id: 2, childId: 2, date: today, status: 'present', checkIn: '08:00 ص' },
    { id: 3, childId: 3, date: today, status: 'absent', checkIn: '-' },
    { id: 4, childId: 1, date: yesterday, status: 'absent', checkIn: '-' },
    { id: 5, childId: 2, date: yesterday, status: 'present', checkIn: '08:10 ص' },
  ];
}
