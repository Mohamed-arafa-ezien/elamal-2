import React, { useState, useEffect, useRef } from 'react';
import { PERMISSION_LIST, DEFAULT_ROLE_PERMISSIONS } from './lib/permissions.js';
import { createPasswordRecord, verifyPassword, MIN_PASSWORD_LENGTH } from './lib/passwords.js';
import { initializeApp, deleteApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, firebaseConfig, isFirebaseConfigured } from './lib/firebase.js';
import LoginScreen from './components/LoginScreen.jsx';
import Header from './components/Header.jsx';
import Sidebar from './components/Sidebar.jsx';
import ClassroomsTab from './components/ClassroomsTab.jsx';
import VideosTab from './components/VideosTab.jsx';
import ActivitiesTab from './components/ActivitiesTab.jsx';
import ReceiptModal from './components/ReceiptModal.jsx';
import BottomNav from './components/BottomNav.jsx';
import StaffTab from './components/StaffTab.jsx';
import DailyReportsTab from './components/DailyReportsTab.jsx';
import { EMPTY_SAFETY, SafetyFormFields, SafetyDetails, SafetyAlertBadge, safetyFromChild, safetyToChildFields } from './components/ChildSafety.jsx';

const DATA_COLLECTIONS = ['children', 'classrooms', 'revenues', 'expenses', 'videos', 'activities', 'attendanceLogs', 'staff', 'salaryPayments', 'dailyReports'];
const DEFAULT_SETTINGS = { name: 'حضانة الأمل الخاصة', subTitle: 'نظام الإدارة الشاملة', logo: null };

export default function App() {
  // Firebase mode: shared online data + email/password login.
  // Local mode (no Firebase config): original localStorage behavior.
  const firebaseMode = isFirebaseConfigured;
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authLoading, setAuthLoading] = useState(firebaseMode);
  const [authError, setAuthError] = useState('');
  const [needsSetup, setNeedsSetup] = useState(false);
  const setupInProgressRef = useRef(false);
  const settingsWriteTimerRef = useRef(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [setupName, setSetupName] = useState('');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isMounted, setIsMounted] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // ✅ إعدادات المؤسسة
  const [settings, setSettings] = useState(() => {
    if (firebaseMode) return { ...DEFAULT_SETTINGS };
    const saved = localStorage.getItem('nursery_settings');
    return saved ? JSON.parse(saved) : { ...DEFAULT_SETTINGS };
  });

  useEffect(() => {
    if (!firebaseMode) localStorage.setItem('nursery_settings', JSON.stringify(settings));
  }, [settings, firebaseMode]);

  // Single entry point for settings changes so Firebase mode syncs them.
  const updateSettings = (next) => {
    setSettings(next);
    if (firebaseMode) {
      // Debounce: settings inputs fire on every keystroke.
      clearTimeout(settingsWriteTimerRef.current);
      settingsWriteTimerRef.current = setTimeout(() => {
        setDoc(doc(db, 'settings', 'main'), next).catch(() => alert('حصلت مشكلة أثناء حفظ الإعدادات، جرّب تاني.'));
      }, 800);
    }
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        // The logo lives inside the settings document; Firestore documents
        // cap at 1MiB and there is no file storage on the free plan.
        if (typeof reader.result === 'string' && reader.result.length > 700 * 1024) {
          alert('الصورة كبيرة قوي، اختار صورة أصغر (أقل من 700 كيلوبايت تقريبًا).');
          return;
        }
        updateSettings({ ...settings, logo: reader.result });
      };
      reader.readAsDataURL(file);
    }
  };

  // فلاتر التقارير
  const [reportFromDate, setReportFromDate] = useState('');
  const [reportToDate, setReportToDate] = useState('');
  const [reportChildId, setReportChildId] = useState('all');
  const [reportClassroom, setReportClassroom] = useState('all');
  const [reportMonth, setReportMonth] = useState(() => new Date().toISOString().slice(0, 7));
  
  // فلاتر الحضور والبحث
  const [searchChildQuery, setSearchChildQuery] = useState('');
  const [attendanceFilterClassroom, setAttendanceFilterClassroom] = useState('all');
  const [attendanceSearchQuery, setAttendanceSearchQuery] = useState('');
  
  // إيصال الدفع
  const [receiptData, setReceiptData] = useState(null);

  // States التعديل
  const [editingChildId, setEditingChildId] = useState(null);
  const [editingUserId, setEditingUserId] = useState(null);

  const [users, setUsers] = useState(() => {
    if (firebaseMode) return [];
    const saved = localStorage.getItem('nursery_users');
    // No default accounts: the first run asks the owner to create the
    // admin account with their own password.
    return saved ? JSON.parse(saved) : [];
  });

  const [userPermissions, setUserPermissions] = useState(() => {
    if (firebaseMode) return {};
    const saved = localStorage.getItem('nursery_user_permissions');
    if (saved) return JSON.parse(saved);
    const initialPerms = {};
    users.forEach(u => { initialPerms[u.id] = { ...DEFAULT_ROLE_PERMISSIONS[u.role] }; });
    return initialPerms;
  });

  const [selectedUserId, setSelectedUserId] = useState(null);

  const [attendanceLogs, setAttendanceLogs] = useState(() => {
    if (firebaseMode) return []; // never seed sample data into Firestore
    const saved = localStorage.getItem('nursery_attendance_logs');
    if (saved) return JSON.parse(saved);
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    return [
      { id: 1, childId: 1, date: today, status: 'present', checkIn: '07:45 ص' },
      { id: 2, childId: 2, date: today, status: 'present', checkIn: '08:00 ص' },
      { id: 3, childId: 3, date: today, status: 'absent', checkIn: '-' },
      { id: 4, childId: 1, date: yesterday, status: 'absent', checkIn: '-' },
      { id: 5, childId: 2, date: yesterday, status: 'present', checkIn: '08:10 ص' },
    ];
  });

  useEffect(() => { if (!firebaseMode) localStorage.setItem('nursery_users', JSON.stringify(users)); }, [users, firebaseMode]);
  useEffect(() => { if (!firebaseMode) localStorage.setItem('nursery_user_permissions', JSON.stringify(userPermissions)); }, [userPermissions, firebaseMode]);
  useEffect(() => { if (!firebaseMode) localStorage.setItem('nursery_attendance_logs', JSON.stringify(attendanceLogs)); }, [attendanceLogs, firebaseMode]);
  useEffect(() => { setIsMounted(true); }, []);

  const hasPermission = (key) => {
    if (!currentUser) return false;
    if (currentUser.role === 'admin') return true;
    const perms = userPermissions[currentUser.id] || currentUser.permissions || DEFAULT_ROLE_PERMISSIONS[currentUser.role];
    // Keys added after a user's permissions were stored (e.g. `staff`)
    // fall back to the role default instead of silently turning off.
    if (perms?.[key] === undefined) return DEFAULT_ROLE_PERMISSIONS[currentUser.role]?.[key] === true;
    return perms[key] === true;
  };

  const toggleUserPermission = (userId, key) => {
    const user = users.find(u => u.id === userId);
    if (user && user.role === 'admin') return alert('لا يمكن تعديل صلاحيات المدير الأساسي!');
    const userPerms = { ...DEFAULT_ROLE_PERMISSIONS[user.role], ...(userPermissions[userId] || user.permissions || {}) };
    const nextPerms = { ...userPerms, [key]: !userPerms[key] };
    setUserPermissions(prev => ({ ...prev, [userId]: nextPerms }));
    if (firebaseMode) {
      // Permissions live on the user profile document in Firebase mode.
      updateDoc(doc(db, 'users', String(userId)), { permissions: nextPerms })
        .catch(() => alert('حصلت مشكلة أثناء حفظ الصلاحيات، جرّب تاني.'));
    }
  };

  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('teacher');

  const [children, setChildren] = useState(() => {
    if (firebaseMode) return []; // never seed sample data into Firestore
    const saved = localStorage.getItem('nursery_children');
    return saved ? JSON.parse(saved) : [
      { id: 1, name: "يوسف محمد", dob: "2022-05-10", joinDate: "2026-08-01", phone: "01012345678", classroom: "فصل الزهور", status: "present", checkIn: "07:45 ص", monthlyFee: 1000, paidFee: 2000, bloodType: "O+", allergies: "لا يوجد", emergencyContact: "01000000000" },
      { id: 2, name: "مريم أحمد", dob: "2021-08-15", joinDate: "2026-09-10", phone: "01198765432", classroom: "فصل الزهور", status: "present", checkIn: "08:00 ص", monthlyFee: 1200, paidFee: 1200, bloodType: "A+", allergies: "حساسية فول", emergencyContact: "01111111111" },
      { id: 3, name: "عمر خالد", dob: "2022-02-20", joinDate: "2026-10-01", phone: "01234567890", classroom: "فصل البراعم", status: "absent", checkIn: "-", monthlyFee: 1000, paidFee: 0, bloodType: "B+", allergies: "لا يوجد", emergencyContact: "01222222222" }
    ];
  });
  
  const [newChildName, setNewChildName] = useState('');
  const [newChildDob, setNewChildDob] = useState('');
  const [newChildJoinDate, setNewChildJoinDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [newChildPhone, setNewChildPhone] = useState('');
  const [newChildClassroom, setNewChildClassroom] = useState('');
  const [newChildMonthlyFee, setNewChildMonthlyFee] = useState('');
  const [newChildBloodType, setNewChildBloodType] = useState('O+');
  const [newChildAllergies, setNewChildAllergies] = useState('');
  const [newChildEmergencyContact, setNewChildEmergencyContact] = useState('');
  const [childSafety, setChildSafety] = useState(EMPTY_SAFETY);
  const [expandedChildId, setExpandedChildId] = useState(null);

  const [revenues, setRevenues] = useState(() => {
    if (firebaseMode) return []; // never seed sample data into Firestore
    const saved = localStorage.getItem('nursery_revenues');
    return saved ? JSON.parse(saved) : [
      { id: 1, title: "تحصيل رسوم - يوسف محمد", amount: 1000, date: "2026-08-01" },
      { id: 2, title: "تحصيل رسوم - مريم أحمد", amount: 1200, date: "2026-09-10" }
    ];
  });

  const [expenses, setExpenses] = useState(() => {
    if (firebaseMode) return []; // never seed sample data into Firestore
    const saved = localStorage.getItem('nursery_expenses');
    return saved ? JSON.parse(saved) : [
      { id: 1, title: "أجور ورواتب المعلمات", amount: 1500, category: "أجور ورواتب", date: "2026-10-01" },
      { id: 2, title: "مستلزمات وأدوات تلوين", amount: 200, category: "مستلزمات تعليمية", date: "2026-10-05" }
    ];
  });
  const [newExpenseTitle, setNewExpenseTitle] = useState('');
  const [newExpenseAmount, setNewExpenseAmount] = useState('');
  const [newExpenseCategory, setNewExpenseCategory] = useState('أجور ورواتب');

  const [classrooms, setClassrooms] = useState(() => {
    if (firebaseMode) return []; // never seed sample data into Firestore
    const saved = localStorage.getItem('nursery_classrooms');
    return saved ? JSON.parse(saved) : [
      { id: 1, name: "فصل البراعم", supervisor: "أستاذة فاطمة", ageGroup: "سنة إلى سنتين" },
      { id: 2, name: "فصل الزهور", supervisor: "أستاذة سارة", ageGroup: "سنتان إلى 3 سنوات" }
    ];
  });
  const [newClassroomName, setNewClassroomName] = useState('');
  const [newClassroomSupervisor, setNewClassroomSupervisor] = useState('');
  const [newClassroomAge, setNewClassroomAge] = useState('');

  const [videos, setVideos] = useState(() => {
    if (firebaseMode) return []; // never seed sample data into Firestore
    const saved = localStorage.getItem('nursery_videos');
    return saved ? JSON.parse(saved) : [{ id: 1, title: "تعليم الحروف العربية للأطفال", url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", category: "تعليمي" }];
  });
  const [newVideoTitle, setNewVideoTitle] = useState('');
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [newVideoCategory, setNewVideoCategory] = useState('تعليمي');

  const [activities, setActivities] = useState(() => {
    if (firebaseMode) return []; // never seed sample data into Firestore
    const saved = localStorage.getItem('nursery_activities');
    return saved ? JSON.parse(saved) : [{ id: 1, title: "نشاط الرسم والتلوين", category: "إنجاز", classroom: "فصل الزهور", time: "09:00 صباحاً" }];
  });
  const [newActivityTitle, setNewActivityTitle] = useState('');
  const [newActivityCategory, setNewActivityCategory] = useState('إنجاز');
  const [newActivityTime, setNewActivityTime] = useState('');

  const [staff, setStaff] = useState(() => {
    if (firebaseMode) return []; // never seed sample data into Firestore
    const saved = localStorage.getItem('nursery_staff');
    return saved ? JSON.parse(saved) : [];
  });

  const [salaryPayments, setSalaryPayments] = useState(() => {
    if (firebaseMode) return []; // never seed sample data into Firestore
    const saved = localStorage.getItem('nursery_salary_payments');
    return saved ? JSON.parse(saved) : [];
  });

  const [dailyReports, setDailyReports] = useState(() => {
    if (firebaseMode) return []; // never seed sample data into Firestore
    const saved = localStorage.getItem('nursery_daily_reports');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => { if (!firebaseMode) localStorage.setItem('nursery_daily_reports', JSON.stringify(dailyReports)); }, [dailyReports, firebaseMode]);
  useEffect(() => { if (!firebaseMode) localStorage.setItem('nursery_staff', JSON.stringify(staff)); }, [staff, firebaseMode]);
  useEffect(() => { if (!firebaseMode) localStorage.setItem('nursery_salary_payments', JSON.stringify(salaryPayments)); }, [salaryPayments, firebaseMode]);
  useEffect(() => { if (!firebaseMode) localStorage.setItem('nursery_children', JSON.stringify(children)); }, [children, firebaseMode]);
  useEffect(() => { if (!firebaseMode) localStorage.setItem('nursery_revenues', JSON.stringify(revenues)); }, [revenues, firebaseMode]);
  useEffect(() => { if (!firebaseMode) localStorage.setItem('nursery_expenses', JSON.stringify(expenses)); }, [expenses, firebaseMode]);
  useEffect(() => { if (!firebaseMode) localStorage.setItem('nursery_classrooms', JSON.stringify(classrooms)); }, [classrooms, firebaseMode]);
  useEffect(() => { if (!firebaseMode) localStorage.setItem('nursery_videos', JSON.stringify(videos)); }, [videos, firebaseMode]);
  useEffect(() => { if (!firebaseMode) localStorage.setItem('nursery_activities', JSON.stringify(activities)); }, [activities, firebaseMode]);

  // --- Firestore write helpers (no-ops in local mode) ---
  const newDocId = (collectionName) => doc(collection(db, collectionName)).id;
  const firestoreSave = (collectionName, item) => {
    if (!firebaseMode) return Promise.resolve();
    const { id, ...data } = item;
    return setDoc(doc(db, collectionName, String(id)), data)
      .catch(() => alert('حصلت مشكلة أثناء الحفظ على الإنترنت، تأكد من الاتصال وجرّب تاني.'));
  };
  const firestoreDelete = (collectionName, id) => {
    if (!firebaseMode) return Promise.resolve();
    return deleteDoc(doc(db, collectionName, String(id)))
      .catch(() => alert('حصلت مشكلة أثناء الحذف على الإنترنت، تأكد من الاتصال وجرّب تاني.'));
  };

  // --- Firebase: first-run check + auth state + profile loading ---
  useEffect(() => {
    if (!firebaseMode) return undefined;
    let cancelled = false;
    getDoc(doc(db, 'meta', 'setup'))
      .then((snap) => { if (!cancelled) setNeedsSetup(!snap.exists()); })
      .catch(() => {
        if (!cancelled) setAuthError('مش قادر أوصل لقاعدة البيانات. تأكد إن Firestore اتعملت وقواعد الأمان اتنشرت في مشروع Firebase.');
      });
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (cancelled) return;
      if (!firebaseUser) {
        setCurrentUser(null);
        setIsLoggedIn(false);
        setAuthLoading(false);
        return;
      }
      try {
        let profileSnap = await getDoc(doc(db, 'users', firebaseUser.uid));
        // First-admin creation signs in before the profile document is
        // written; give it a few seconds instead of signing back out.
        for (let attempt = 0; attempt < 20 && !profileSnap.exists() && setupInProgressRef.current; attempt += 1) {
          await new Promise((resolve) => setTimeout(resolve, 500));
          if (cancelled) return;
          profileSnap = await getDoc(doc(db, 'users', firebaseUser.uid));
        }
        if (cancelled) return;
        if (profileSnap.exists()) {
          setCurrentUser({ id: firebaseUser.uid, ...profileSnap.data() });
          setIsLoggedIn(true);
          setActiveTab('dashboard');
        } else {
          // Recovery: first admin claimed setup but the profile write was
          // interrupted. The setup doc names this uid, so rules allow
          // creating the admin profile now.
          const setupSnap = await getDoc(doc(db, 'meta', 'setup'));
          if (!cancelled && setupSnap.exists() && setupSnap.data().adminUid === firebaseUser.uid) {
            const profile = {
              name: firebaseUser.displayName || 'مدير النظام',
              email: firebaseUser.email,
              role: 'admin',
              roleLabel: 'مدير النظام',
              permissions: { ...DEFAULT_ROLE_PERMISSIONS.admin },
            };
            await setDoc(doc(db, 'users', firebaseUser.uid), profile);
            if (cancelled) return;
            setCurrentUser({ id: firebaseUser.uid, ...profile });
            setIsLoggedIn(true);
            setActiveTab('dashboard');
          } else if (!cancelled) {
            setAuthError('الحساب ده مش مربوط بملف مستخدم في النظام. كلّم مدير النظام.');
            await signOut(auth);
            setCurrentUser(null);
            setIsLoggedIn(false);
          }
        }
      } catch (err) {
        if (!cancelled) setAuthError('حصلت مشكلة أثناء تسجيل الدخول، جرّب تاني.');
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    });
    return () => { cancelled = true; unsubscribe(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseMode]);

  // --- Firebase: realtime data sync for the signed-in user ---
  useEffect(() => {
    if (!firebaseMode || !currentUser) return undefined;
    const setters = {
      children: setChildren,
      classrooms: setClassrooms,
      revenues: setRevenues,
      expenses: setExpenses,
      videos: setVideos,
      activities: setActivities,
      attendanceLogs: setAttendanceLogs,
      staff: setStaff,
      salaryPayments: setSalaryPayments,
      dailyReports: setDailyReports,
    };
    const onError = () => alert('حصلت مشكلة أثناء مزامنة البيانات، تأكد من الاتصال بالإنترنت.');
    const unsubscribes = DATA_COLLECTIONS.map((name) =>
      onSnapshot(collection(db, name), (snap) => {
        setters[name](snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }, onError)
    );
    unsubscribes.push(onSnapshot(doc(db, 'settings', 'main'), (snap) => {
      if (snap.exists()) setSettings({ ...DEFAULT_SETTINGS, ...snap.data() });
    }, onError));
    unsubscribes.push(onSnapshot(doc(db, 'users', String(currentUser.id)), (snap) => {
      if (!snap.exists()) {
        alert('تم إلغاء حسابك من النظام، هيتم تسجيل خروجك.');
        signOut(auth).catch(() => {});
        return;
      }
      setCurrentUser((prev) => (prev ? { ...prev, ...snap.data(), id: prev.id } : prev));
    }, onError));
    if (currentUser.role === 'admin') {
      unsubscribes.push(onSnapshot(collection(db, 'users'), (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setUsers(list);
        const perms = {};
        list.forEach((u) => { perms[u.id] = u.permissions || { ...DEFAULT_ROLE_PERMISSIONS[u.role] }; });
        setUserPermissions(perms);
      }, onError));
    } else {
      setUsers([currentUser]);
      setUserPermissions({ [currentUser.id]: currentUser.permissions || { ...DEFAULT_ROLE_PERMISSIONS[currentUser.role] } });
    }
    return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseMode, currentUser?.id, currentUser?.role]);

  const downloadCSV = (data, filename, headers) => {
    const csvRows = [];
    csvRows.push(headers.join(','));
    for (const row of data) {
      const values = headers.map(header => {
        const escaped = ('' + row[header]).replace(/"/g, '\\"');
        return `"${escaped}"`;
      });
      csvRows.push(values.join(','));
    }
    const blob = new Blob(['\uFEFF' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportData = () => {
    const safeUsers = users.map(({ password, passwordHash, passwordSalt, ...rest }) => rest);
    const backupData = { users: safeUsers, children, revenues, expenses, classrooms, videos, activities, userPermissions, attendanceLogs, staff, salaryPayments, dailyReports, settings };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nursery_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportData = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (firebaseMode) {
          // Write data collections to Firestore. User accounts are not
          // imported: they are tied to Firebase Auth uids, so they must be
          // created from the permissions tab instead.
          const batch = writeBatch(db);
          DATA_COLLECTIONS.forEach((name) => {
            (parsed[name] || []).forEach((item) => {
              const { id, ...data } = item;
              if (name === 'attendanceLogs' && data.childId !== undefined) data.childId = String(data.childId);
              if (name === 'dailyReports' && data.childId !== undefined) data.childId = String(data.childId);
              if (name === 'salaryPayments') {
                if (data.staffId !== undefined) data.staffId = String(data.staffId);
                if (data.expenseId !== undefined) data.expenseId = String(data.expenseId);
              }
              batch.set(doc(db, name, id !== undefined ? String(id) : newDocId(name)), data);
            });
          });
          if (parsed.settings) batch.set(doc(db, 'settings', 'main'), parsed.settings);
          await batch.commit();
          alert('تم استرجاع البيانات على الإنترنت بنجاح! ✨ ملحوظة: حسابات المستخدمين ما بتتستوردش، بتتعمل من قسم الصلاحيات.');
          return;
        }
        if (parsed.children) setChildren(parsed.children);
        if (parsed.revenues) setRevenues(parsed.revenues);
        if (parsed.expenses) setExpenses(parsed.expenses);
        if (parsed.classrooms) setClassrooms(parsed.classrooms);
        if (parsed.videos) setVideos(parsed.videos);
        if (parsed.activities) setActivities(parsed.activities);
        if (parsed.users) setUsers(parsed.users);
        if (parsed.userPermissions) setUserPermissions(parsed.userPermissions);
        if (parsed.attendanceLogs) setAttendanceLogs(parsed.attendanceLogs);
        if (parsed.staff) setStaff(parsed.staff);
        if (parsed.salaryPayments) setSalaryPayments(parsed.salaryPayments);
        if (parsed.dailyReports) setDailyReports(parsed.dailyReports);
        if (parsed.settings) setSettings(parsed.settings);
        alert('تم استرجاع كافة البيانات بنجاح تام! ✨');
      } catch (err) {
        alert('حدث خطأ: ملف النسخة الاحتياطية غير صالح!');
      }
    };
    reader.readAsText(file);
  };

  const calculateTotalDueFee = (child) => {
    if (!child.joinDate || !child.monthlyFee) return Number(child.monthlyFee) || 0;
    const join = new Date(child.joinDate);
    const today = new Date();
    let months = (today.getFullYear() - join.getFullYear()) * 12 + (today.getMonth() - join.getMonth());
    if (today.getDate() >= join.getDate()) months += 1;
    months = Math.max(1, months);
    return months * Number(child.monthlyFee);
  };

  const totalPaidRevenue = revenues.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const totalDueFeesAll = children.reduce((sum, c) => sum + calculateTotalDueFee(c), 0);
  const totalReceivableBalance = totalDueFeesAll - totalPaidRevenue;
  const netIncome = totalPaidRevenue - totalExpenses;

  const presentCount = children.filter(c => c.status === 'present').length;
  const absentCount = children.filter(c => c.status === 'absent').length;
  const attendancePercentage = children.length === 0 ? 0 : Math.round((presentCount / children.length) * 100);

  // Children with money still owed, using the same fee calculation as the
  // fees tab (total due since joining minus what was paid).
  const overdueChildren = children
    .map((child) => ({ child, remaining: calculateTotalDueFee(child) - (Number(child.paidFee) || 0) }))
    .filter((entry) => entry.remaining > 0)
    .sort((a, b) => b.remaining - a.remaining);
  const overdueTotal = overdueChildren.reduce((sum, entry) => sum + entry.remaining, 0);

  // Monthly attendance summary per child for the reports tab.
  const monthlyAttendanceRows = children
    .filter((child) => reportClassroom === 'all' || child.classroom === reportClassroom)
    .map((child) => {
      const logs = attendanceLogs.filter((log) => String(log.childId) === String(child.id) && String(log.date || '').startsWith(reportMonth));
      const present = logs.filter((log) => log.status === 'present').length;
      const absent = logs.filter((log) => log.status === 'absent').length;
      const total = present + absent;
      return { child, present, absent, total, percentage: total === 0 ? null : Math.round((present / total) * 100) };
    });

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
  
  const childrenForFilter = reportClassroom === 'all' ? children : children.filter(c => c.classroom === reportClassroom);
  const searchedChildren = children.filter(c => c.name.includes(searchChildQuery) || c.phone.includes(searchChildQuery));

  const attendanceDisplayChildren = children.filter(c => {
    const matchClass = attendanceFilterClassroom === 'all' || c.classroom === attendanceFilterClassroom;
    const matchName = c.name.includes(attendanceSearchQuery);
    return matchClass && matchName;
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (firebaseMode) {
      try {
        await signInWithEmailAndPassword(auth, usernameInput.trim(), passwordInput);
        setPasswordInput('');
        // onAuthStateChanged loads the profile and opens the app.
      } catch (err) {
        alert('البريد الإلكتروني أو كلمة المرور غير صحيحة!');
      }
      return;
    }
    const candidate = users.find(u => u.username === usernameInput.trim());
    if (candidate && await verifyPassword(candidate, passwordInput)) {
      let loggedInUser = candidate;
      if (!candidate.passwordHash) {
        // Upgrade a legacy plain-text password to a salted hash.
        const record = await createPasswordRecord(passwordInput);
        loggedInUser = { ...candidate, ...record };
        delete loggedInUser.password;
        setUsers(users.map(u => u.id === candidate.id ? loggedInUser : u));
      }
      const { password, passwordHash, passwordSalt, ...safeUser } = loggedInUser;
      setCurrentUser(safeUser);
      setPasswordInput('');
      setIsLoggedIn(true);
      setActiveTab('dashboard');
    } else {
      alert('اسم المستخدم أو كلمة المرور غير مسجلة بشكل صحيح!');
    }
  };

  const handleForgotPassword = async () => {
    if (!usernameInput.trim()) return alert('اكتب بريدك الإلكتروني الأول، وبعدين دوس نسيت كلمة المرور.');
    try {
      await sendPasswordResetEmail(auth, usernameInput.trim());
      alert('اتبعت لك رابط إعادة تعيين كلمة المرور على بريدك الإلكتروني.');
    } catch (err) {
      alert('مش قادر أبعت رابط إعادة التعيين، تأكد من البريد الإلكتروني.');
    }
  };

  const handleLogout = async () => {
    if (firebaseMode) {
      try { await signOut(auth); } catch (err) { /* already signed out */ }
      setChildren([]); setClassrooms([]); setRevenues([]); setExpenses([]);
      setVideos([]); setActivities([]); setAttendanceLogs([]); setUsers([]);
      setStaff([]); setSalaryPayments([]); setDailyReports([]);
    }
    setIsLoggedIn(false);
    setCurrentUser(null);
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    if (passwordInput.length < MIN_PASSWORD_LENGTH) {
      return alert(`كلمة المرور لازم تكون ${MIN_PASSWORD_LENGTH} حروف على الأقل!`);
    }
    if (firebaseMode) {
      setupInProgressRef.current = true;
      try {
        const credential = await createUserWithEmailAndPassword(auth, usernameInput.trim(), passwordInput);
        const uid = credential.user.uid;
        await updateProfile(credential.user, { displayName: setupName.trim() });
        // Claim first-run setup, then create the admin profile. Rules only
        // allow this while meta/setup does not exist, and only for the uid
        // recorded there. If two people race, the first claim wins and the
        // other account ends up with no profile and no data access.
        await setDoc(doc(db, 'meta', 'setup'), { adminUid: uid, createdAt: new Date().toISOString() });
        await setDoc(doc(db, 'users', uid), {
          name: setupName.trim(),
          email: usernameInput.trim(),
          role: 'admin',
          roleLabel: 'مدير النظام',
          permissions: { ...DEFAULT_ROLE_PERMISSIONS.admin },
        });
        await setDoc(doc(db, 'settings', 'main'), { ...DEFAULT_SETTINGS });
        setNeedsSetup(false);
        setPasswordInput('');
        // onAuthStateChanged loads the profile and opens the app.
      } catch (err) {
        alert(err?.code === 'auth/email-already-in-use'
          ? 'البريد الإلكتروني ده مسجل بالفعل، جرّب تسجل دخول.'
          : 'حصلت مشكلة أثناء إنشاء حساب المدير، جرّب تاني.');
      } finally {
        setupInProgressRef.current = false;
      }
      return;
    }
    if (passwordInput.length < MIN_PASSWORD_LENGTH) {
      return alert(`كلمة المرور لازم تكون ${MIN_PASSWORD_LENGTH} حروف على الأقل!`);
    }
    const record = await createPasswordRecord(passwordInput);
    const admin = {
      id: Date.now(),
      username: usernameInput.trim(),
      name: setupName.trim(),
      role: 'admin',
      roleLabel: 'مدير النظام',
      ...record,
    };
    setUsers([admin]);
    setUserPermissions({ [admin.id]: { ...DEFAULT_ROLE_PERMISSIONS.admin } });
    const { passwordHash, passwordSalt, ...safeUser } = admin;
    setCurrentUser(safeUser);
    setPasswordInput('');
    setIsLoggedIn(true);
    setActiveTab('dashboard');
  };

  const startEditChild = (child) => {
    setEditingChildId(child.id);
    setNewChildName(child.name);
    setNewChildDob(child.dob);
    setNewChildJoinDate(child.joinDate);
    setNewChildPhone(child.phone);
    setNewChildClassroom(child.classroom);
    setNewChildMonthlyFee(child.monthlyFee);
    setNewChildBloodType(child.bloodType || 'O+');
    setNewChildAllergies(child.allergies && child.allergies !== 'لا يوجد' ? child.allergies : '');
    setNewChildEmergencyContact(child.emergencyContact || '');
    setChildSafety(safetyFromChild(child));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEditChild = () => {
    setEditingChildId(null);
    setNewChildName(''); setNewChildDob(''); setNewChildJoinDate(new Date().toISOString().split('T')[0]); setNewChildPhone(''); setNewChildMonthlyFee(''); setNewChildAllergies(''); setNewChildEmergencyContact('');
    setChildSafety(EMPTY_SAFETY);
  };

  const handleSaveChild = (e) => {
    e.preventDefault();
    if (editingChildId) {
      const existing = children.find(c => c.id === editingChildId) || {};
      const updatedChild = {
        ...existing, id: editingChildId, name: newChildName, dob: newChildDob, joinDate: newChildJoinDate, phone: newChildPhone,
        classroom: newChildClassroom || classrooms[0]?.name || '', monthlyFee: Number(newChildMonthlyFee), bloodType: newChildBloodType,
        allergies: newChildAllergies.trim() || 'لا يوجد', ...safetyToChildFields(childSafety)
      };
      setChildren(children.map(c => c.id === editingChildId ? updatedChild : c));
      firestoreSave('children', updatedChild);
      alert('تم تحديث بيانات الطفل بنجاح!');
      cancelEditChild();
    } else {
      const newChild = {
        id: firebaseMode ? newDocId('children') : Date.now(), name: newChildName, dob: newChildDob, joinDate: newChildJoinDate || new Date().toISOString().split('T')[0], 
        phone: newChildPhone, classroom: newChildClassroom || classrooms[0]?.name || '', status: 'absent', checkIn: '-', monthlyFee: Number(newChildMonthlyFee), 
        paidFee: 0, bloodType: newChildBloodType, allergies: newChildAllergies.trim() || 'لا يوجد', ...safetyToChildFields(childSafety)
      };
      setChildren([...children, newChild]);
      firestoreSave('children', newChild);
      setNewChildName(''); setNewChildDob(''); setNewChildJoinDate(new Date().toISOString().split('T')[0]); setNewChildPhone(''); setNewChildMonthlyFee(''); setNewChildAllergies(''); setNewChildEmergencyContact('');
      setChildSafety(EMPTY_SAFETY);
      alert('تم إضافة الطفل بنجاح!');
    }
  };

  const startEditUser = (user) => {
    setEditingUserId(user.id);
    setNewName(user.name);
    setNewUsername(firebaseMode ? (user.email || '') : user.username);
    setNewPassword('');
    setNewRole(user.role);
  };

  const cancelEditUser = () => {
    setEditingUserId(null);
    setNewUsername(''); setNewPassword(''); setNewName(''); setNewRole('teacher');
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    const roleLabel = newRole === 'admin' ? 'مدير النظام' : newRole === 'teacher' ? 'معلمة' : 'محاسب';
    if (firebaseMode) {
      const email = newUsername.trim();
      if (editingUserId) {
        // Email/password belong to Firebase Auth and cannot be changed for
        // another user from here; use the password-reset button instead.
        try {
          await updateDoc(doc(db, 'users', String(editingUserId)), { name: newName.trim(), role: newRole, roleLabel });
          alert('تم تحديث بيانات المستخدم بنجاح!');
          cancelEditUser();
        } catch (err) {
          alert('حصلت مشكلة أثناء تحديث المستخدم، جرّب تاني.');
        }
        return;
      }
      if (users.some(u => u.email === email)) return alert('البريد الإلكتروني ده مستخدم بالفعل!');
      if (newPassword.length < MIN_PASSWORD_LENGTH) {
        return alert(`كلمة المرور لازم تكون ${MIN_PASSWORD_LENGTH} حروف على الأقل!`);
      }
      // Create the account on a secondary Firebase app so the admin
      // stays signed in on the main one.
      const secondaryApp = initializeApp(firebaseConfig, `secondary-${Date.now()}`);
      try {
        const secondaryAuth = getAuth(secondaryApp);
        const credential = await createUserWithEmailAndPassword(secondaryAuth, email, newPassword);
        const newUid = credential.user.uid;
        await signOut(secondaryAuth);
        await setDoc(doc(db, 'users', newUid), {
          name: newName.trim(),
          email,
          role: newRole,
          roleLabel,
          permissions: { ...DEFAULT_ROLE_PERMISSIONS[newRole] },
        });
        setNewUsername(''); setNewPassword(''); setNewName('');
        alert('تم إضافة المستخدم بنجاح!');
      } catch (err) {
        alert(err?.code === 'auth/email-already-in-use'
          ? 'البريد الإلكتروني ده مسجل بالفعل!'
          : 'حصلت مشكلة أثناء إضافة المستخدم، جرّب تاني.');
      } finally {
        await deleteApp(secondaryApp).catch(() => {});
      }
      return;
    }
    const username = newUsername.trim();
    if (users.some(u => u.username === username && u.id !== editingUserId)) {
      return alert('اسم المستخدم ده مستخدم بالفعل!');
    }
    if (!editingUserId && newPassword.length < MIN_PASSWORD_LENGTH) {
      return alert(`كلمة المرور لازم تكون ${MIN_PASSWORD_LENGTH} حروف على الأقل!`);
    }
    if (editingUserId && newPassword && newPassword.length < MIN_PASSWORD_LENGTH) {
      return alert(`كلمة المرور لازم تكون ${MIN_PASSWORD_LENGTH} حروف على الأقل!`);
    }
    // Blank password while editing keeps the current one.
    const passwordRecord = newPassword ? await createPasswordRecord(newPassword) : null;
    if (editingUserId) {
      setUsers(users.map(u => {
        if (u.id !== editingUserId) return u;
        const updated = { ...u, username, name: newName.trim(), role: newRole, roleLabel };
        if (passwordRecord) {
          Object.assign(updated, passwordRecord);
          delete updated.password;
        }
        return updated;
      }));
      alert('تم تحديث بيانات المستخدم بنجاح!');
      cancelEditUser();
    } else {
      const newUserId = Date.now();
      setUsers([...users, { id: newUserId, username, name: newName.trim(), role: newRole, roleLabel, ...passwordRecord }]);
      setUserPermissions(prev => ({ ...prev, [newUserId]: { ...DEFAULT_ROLE_PERMISSIONS[newRole] } }));
      setNewUsername(''); setNewPassword(''); setNewName('');
      alert('تم إضافة المستخدم بنجاح!');
    }
  };

  const handleResetUserPassword = async (user) => {
    if (!user.email) return;
    if (!window.confirm(`ابعت رابط إعادة تعيين كلمة المرور لـ ${user.name} على ${user.email}؟`)) return;
    try {
      await sendPasswordResetEmail(auth, user.email);
      alert('اتبعت رابط إعادة تعيين كلمة المرور على بريد المستخدم.');
    } catch (err) {
      alert('مش قادر أبعت رابط إعادة التعيين، جرّب تاني.');
    }
  };

  const handlePaymentUpdate = (childId, addedAmount) => {
    const amount = Number(addedAmount);
    if (isNaN(amount) || amount <= 0) return;
    const child = children.find(c => c.id === childId);
    if (!child) return;
    const currentBalance = calculateTotalDueFee(child) - (Number(child.paidFee) || 0);
    const newBalance = currentBalance - amount;
    const updatedChild = { ...child, paidFee: (Number(child.paidFee) || 0) + amount };
    setChildren(children.map(c => c.id === childId ? updatedChild : c));
    firestoreSave('children', updatedChild);
    const revenue = { id: firebaseMode ? newDocId('revenues') : Date.now(), title: `تحصيل رسوم - ${child.name}`, amount: amount, date: new Date().toISOString().split('T')[0] };
    setRevenues([...revenues, revenue]);
    firestoreSave('revenues', revenue);
    setReceiptData({ childName: child.name, amountPaid: amount, remaining: newBalance > 0 ? newBalance : 0, date: new Date().toLocaleDateString('ar-EG'), time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) });
  };

  const sendWhatsApp = (child, balance) => {
    let cleanPhone = child.phone.replace(/\D/g, '');
    if (cleanPhone.startsWith('00')) cleanPhone = cleanPhone.substring(2);
    if (cleanPhone.startsWith('0')) cleanPhone = '20' + cleanPhone.substring(1);
    else if (cleanPhone.startsWith('1') && cleanPhone.length === 10) cleanPhone = '20' + cleanPhone;
    const msg = `أهلاً أ/ ${child.name.split(' ')[0]}، نود تذكيركم بضرورة سداد باقي أقساط الطفل ${child.name} وقدرها ${balance} جنيه. شكراً لكم - ${settings.name}.`;
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  // One daily report per child per day: saving again edits the same doc.
  const handleSaveDailyReport = (report) => {
    const existing = dailyReports.find((r) => String(r.childId) === String(report.childId) && r.date === report.date);
    const saved = { ...existing, ...report, id: existing ? existing.id : (firebaseMode ? newDocId('dailyReports') : Date.now()) };
    setDailyReports(existing ? dailyReports.map((r) => (r.id === existing.id ? saved : r)) : [...dailyReports, saved]);
    firestoreSave('dailyReports', saved);
    alert(existing ? 'تم تحديث التقرير اليومي ✔️' : 'تم حفظ التقرير اليومي ✔️');
  };

  const deleteDailyReport = (report) => {
    setDailyReports(dailyReports.filter((r) => r.id !== report.id));
    firestoreDelete('dailyReports', report.id);
  };

  const sendDailyReportWhatsApp = (child, report) => {
    if (!child.phone) return alert('ما فيش رقم تليفون مسجل لولي أمر الطفل ده.');
    let cleanPhone = String(child.phone).replace(/\D/g, '');
    if (cleanPhone.startsWith('00')) cleanPhone = cleanPhone.substring(2);
    if (cleanPhone.startsWith('0')) cleanPhone = '20' + cleanPhone.substring(1);
    else if (cleanPhone.startsWith('1') && cleanPhone.length === 10) cleanPhone = '20' + cleanPhone;
    if (!cleanPhone) return alert('رقم تليفون ولي الأمر مش مظبوط.');
    const lines = [
      `أهلاً بيكم 🌸 تقرير ${child.name} اليومي في ${settings.name} (${report.date}):`,
      `🍽️ الأكل: ${report.meals}${report.mealNotes ? ` - ${report.mealNotes}` : ''}`,
      `😴 النوم: ${report.sleep}${report.sleepDuration ? ` (${report.sleepDuration})` : ''}`,
      `😊 المزاج: ${report.mood}`,
    ];
    if (report.activity) lines.push(`🎨 نشاط اليوم: ${report.activity}`);
    if (report.teacherNote) lines.push(`💬 ملحوظة المعلمة: ${report.teacherNote}`);
    lines.push('شكراً ليكم 🌷');
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank');
  };

  const printReceipt = () => {
    if (!receiptData) return;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html dir="rtl"><head><title>إيصال دفع</title><style>body { font-family: 'Segoe UI', sans-serif; padding: 30px; text-align: right; } .header { text-align: center; border-bottom: 2px dashed #ccc; margin-bottom: 20px; padding-bottom: 10px; display: flex; flex-direction: column; align-items: center; } .logo { width: 100px; height: 100px; object-fit: contain; margin-bottom: 10px; } .row { display: flex; justify-content: space-between; margin-bottom: 12px; border-bottom: 1px solid #eee; padding-bottom: 8px; } .total { background-color: #ecfdf5; padding: 12px; font-weight: bold; color: #047857; }</style></head>
      <body>
        <div class="header">
          ${settings.logo ? `<img src="${settings.logo}" class="logo" alt="Logo" />` : ''}
          <h2>${settings.name}</h2>
          <p>إيصال استلام نقدية</p>
        </div>
        <div class="row"><span>اسم الطالب:</span> <strong>${receiptData.childName}</strong></div>
        <div class="row"><span>التاريخ:</span> <strong>${receiptData.date} - ${receiptData.time}</strong></div>
        <div class="row total"><span>المبلغ المدفوع:</span> <strong>${receiptData.amountPaid} ج.م</strong></div>
        <div class="row"><span>المتبقي:</span> <strong>${receiptData.remaining} ج.م</strong></div>
        <div style="text-align:center; margin-top:50px;">توقيع المحاسب: ....................</div>
      </body></html>
    `);
    printWindow.document.close();
    setTimeout(() => { printWindow.print(); printWindow.close(); }, 250);
  };

  const handleAddExpense = (e) => {
    e.preventDefault();
    const expense = { id: firebaseMode ? newDocId('expenses') : Date.now(), title: newExpenseTitle, amount: Number(newExpenseAmount), category: newExpenseCategory, date: new Date().toISOString().split('T')[0] };
    setExpenses([...expenses, expense]);
    firestoreSave('expenses', expense);
    setNewExpenseTitle(''); setNewExpenseAmount('');
  };

  const handleAddClassroom = (e) => {
    e.preventDefault();
    const classroom = { id: firebaseMode ? newDocId('classrooms') : Date.now(), name: newClassroomName, supervisor: newClassroomSupervisor || 'غير محدد', ageGroup: newClassroomAge || 'عام' };
    setClassrooms([...classrooms, classroom]);
    firestoreSave('classrooms', classroom);
    setNewClassroomName(''); setNewClassroomSupervisor(''); setNewClassroomAge('');
  };

  const handleAddVideo = (e) => {
    e.preventDefault();
    const video = { id: firebaseMode ? newDocId('videos') : Date.now(), title: newVideoTitle, url: newVideoUrl, category: newVideoCategory };
    setVideos([...videos, video]);
    firestoreSave('videos', video);
    setNewVideoTitle(''); setNewVideoUrl('');
  };

  const handleAddActivity = (e) => {
    e.preventDefault();
    const activity = { id: firebaseMode ? newDocId('activities') : Date.now(), title: newActivityTitle, category: newActivityCategory, classroom: 'جميع الفصول', time: newActivityTime };
    setActivities([...activities, activity]);
    firestoreSave('activities', activity);
    setNewActivityTitle(''); setNewActivityTime('');
  };

  const deleteChild = (id) => { if (window.confirm('حذف الطفل؟')) { setChildren(children.filter(c => c.id !== id)); firestoreDelete('children', id); } };
  const deleteClassroom = (id) => { if (window.confirm('حذف الفصل؟')) { setClassrooms(classrooms.filter(c => c.id !== id)); firestoreDelete('classrooms', id); } };
  const deleteExpense = (id) => { if (window.confirm('حذف المصروف؟')) { setExpenses(expenses.filter(c => c.id !== id)); firestoreDelete('expenses', id); } };
  const deleteRevenue = (id) => { if (window.confirm('حذف الإيراد؟')) { setRevenues(revenues.filter(c => c.id !== id)); firestoreDelete('revenues', id); } };
  const deleteVideo = (id) => { if (window.confirm('حذف الفيديو؟')) { setVideos(videos.filter(c => c.id !== id)); firestoreDelete('videos', id); } };
  const deleteActivity = (id) => { if (window.confirm('حذف النشاط؟')) { setActivities(activities.filter(c => c.id !== id)); firestoreDelete('activities', id); } };
  const handleSaveStaff = (member) => {
    if (member.id) {
      const existing = staff.find((s) => s.id === member.id) || {};
      const updated = { ...existing, ...member };
      setStaff(staff.map((s) => (s.id === member.id ? updated : s)));
      firestoreSave('staff', updated);
      alert('تم تحديث بيانات الموظف بنجاح!');
    } else {
      const newMember = { ...member, id: firebaseMode ? newDocId('staff') : Date.now() };
      setStaff([...staff, newMember]);
      firestoreSave('staff', newMember);
      alert('تم إضافة الموظف بنجاح!');
    }
  };

  const deleteStaff = (id) => {
    if (window.confirm('حذف الموظف؟ سجل رواتبه المصروفة هيفضل موجود في سجل الصرف والمصروفات.')) {
      setStaff(staff.filter((s) => s.id !== id));
      firestoreDelete('staff', id);
    }
  };

  // Paying a salary records the payment AND a matching expense (category
  // رواتب) so the accounting tab and reports stay consistent. Returns
  // false when the user cancels (e.g. duplicate month warning).
  const handlePaySalary = ({ staff: member, month, amount, date }) => {
    if (!month || !(amount > 0)) { alert('اكتب شهر الراتب ومبلغ أكبر من صفر.'); return false; }
    const duplicate = salaryPayments.some((p) => String(p.staffId) === String(member.id) && p.month === month);
    if (duplicate && !window.confirm(`خد بالك: ${member.name} اتصرف له راتب شهر ${month} قبل كده. تصرف راتب تاني لنفس الشهر؟`)) {
      return false;
    }
    const expense = {
      id: firebaseMode ? newDocId('expenses') : Date.now(),
      title: `راتب ${member.name} - ${month}`,
      amount,
      category: 'رواتب',
      date,
    };
    const payment = {
      id: firebaseMode ? newDocId('salaryPayments') : Date.now() + 1,
      staffId: member.id,
      staffName: member.name,
      month,
      amount,
      date,
      expenseId: expense.id,
    };
    setExpenses([...expenses, expense]);
    firestoreSave('expenses', expense);
    setSalaryPayments([...salaryPayments, payment]);
    firestoreSave('salaryPayments', payment);
    alert(`تم صرف راتب ${member.name} عن شهر ${month} بنجاح!`);
    return true;
  };

  const deleteSalaryPayment = (payment) => {
    if (!window.confirm(`حذف عملية صرف راتب ${payment.staffName} عن شهر ${payment.month}؟ هيتمسح معاها المصروف المرتبط بيها.`)) return;
    setSalaryPayments(salaryPayments.filter((p) => p.id !== payment.id));
    firestoreDelete('salaryPayments', payment.id);
    if (payment.expenseId !== undefined && payment.expenseId !== null) {
      setExpenses(expenses.filter((e) => String(e.id) !== String(payment.expenseId)));
      firestoreDelete('expenses', payment.expenseId);
    }
  };

  const deleteUser = (id) => {
    if (window.confirm(firebaseMode ? 'حذف حساب المستخدم؟ هيتمنع من دخول النظام فورًا.' : 'حذف الحساب؟')) {
      if (firebaseMode) {
        // Deletes the profile, which is what grants data access. The
        // Firebase Auth account itself can only be removed from the
        // Firebase console (or by the user), but without a profile it
        // cannot read or write any nursery data.
        firestoreDelete('users', id);
      }
      setUsers(users.filter(u => u.id !== id));
      setUserPermissions(prev => { const newPerms = { ...prev }; delete newPerms[id]; return newPerms; });
      if (selectedUserId === id) setSelectedUserId(null);
    }
  };

  const handleStatusChange = (id, status) => {
    const today = new Date().toISOString().split('T')[0];
    const currentTime = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    const checkInTime = status !== 'absent' ? currentTime : '-';
    const child = children.find(c => c.id === id);
    if (child) {
      const updatedChild = { ...child, status, checkIn: checkInTime };
      setChildren(children.map(c => c.id === id ? updatedChild : c));
      firestoreSave('children', updatedChild);
    }
    const existingLog = attendanceLogs.find(log => String(log.childId) === String(id) && log.date === today);
    const log = existingLog
      ? { ...existingLog, childId: id, status, checkIn: checkInTime }
      : { id: firebaseMode ? newDocId('attendanceLogs') : Date.now(), childId: id, date: today, status, checkIn: checkInTime };
    setAttendanceLogs(existingLog
      ? attendanceLogs.map(l => l.id === existingLog.id ? log : l)
      : [...attendanceLogs, log]);
    firestoreSave('attendanceLogs', log);
  };

  const maxFinance = Math.max(totalPaidRevenue, totalExpenses, Math.abs(netIncome), 1000); 
  const revenueHeight = Math.min((totalPaidRevenue / maxFinance) * 100, 100);
  const expenseHeight = Math.min((totalExpenses / maxFinance) * 100, 100);
  const netHeight = Math.min((Math.abs(netIncome) / maxFinance) * 100, 100);

  if (!isLoggedIn) {
    return (
      <LoginScreen
        settings={settings}
        firebaseMode={firebaseMode}
        authLoading={authLoading}
        authError={authError}
        isFirstRun={firebaseMode ? needsSetup : users.length === 0}
        setupName={setupName}
        setSetupName={setSetupName}
        usernameInput={usernameInput}
        setUsernameInput={setUsernameInput}
        passwordInput={passwordInput}
        setPasswordInput={setPasswordInput}
        handleLogin={handleLogin}
        handleCreateAdmin={handleCreateAdmin}
        handleForgotPassword={handleForgotPassword}
      />
    );
  }

  return (
    <div dir="rtl" className={`min-h-screen flex flex-col font-sans transition-colors duration-300 ${isDarkMode ? 'dark bg-slate-900 text-slate-100' : 'bg-cream text-slate-900'}`}>
      
      <style>{`
        @keyframes slideUpFade { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
        .animate-slide-up { animation: slideUpFade 0.6s ease-out forwards; }
        @keyframes growBar { from { height: 0; } to { height: var(--target-height); } }
        .animate-bar { animation: growBar 1s ease-out forwards; }
        .dark .bg-white { background-color: #1e293b; color: #e2e8f0; }
        .dark .bg-slate-50 { background-color: #0f172a; }
        .dark .bg-slate-100 { background-color: #334155; }
        .dark .text-slate-800, .dark .text-slate-700, .dark .text-slate-600 { color: #cbd5e1; }
        .dark .border-slate-200, .dark .border-slate-300 { border-color: #334155; }
        .dark input, .dark select { background-color: #0f172a; border-color: #334155; color: white; }
        @media print { @page { margin: 15mm; } body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
      `}</style>

      <Header
        settings={settings}
        isDarkMode={isDarkMode}
        setIsDarkMode={setIsDarkMode}
        isMobileMenuOpen={isMobileMenuOpen}
        setIsMobileMenuOpen={setIsMobileMenuOpen}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      <div className="flex-1 w-full max-w-[1400px] mx-auto flex flex-col md:flex-row p-4 sm:p-6 pb-28 md:pb-6 gap-4 sm:gap-6 print:p-0 print:block">
        
        <Sidebar
          isMobileMenuOpen={isMobileMenuOpen}
          setIsMobileMenuOpen={setIsMobileMenuOpen}
          isDarkMode={isDarkMode}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          hasPermission={hasPermission}
        />

        <main className="flex-1 min-w-0 print:w-full print:m-0">
          
          {activeTab === 'dashboard' && hasPermission('viewDashboard') && (
            <div className="space-y-6 print:hidden">
              <div className={`bg-gradient-to-l from-indigo-600 to-indigo-800 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 transform transition-all duration-700 ${isMounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
                <div><h2 className="text-xl sm:text-2xl font-extrabold mb-2">مرحباً بك أ. {currentUser?.name} ✨</h2><p className="text-indigo-200 text-xs sm:text-sm">نظامك الإداري والمالي جاهز لمتابعة كل التفاصيل.</p></div>
                {hasPermission('backupData') && (
                  <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                    <button onClick={handleExportData} className="bg-emerald-500 hover:bg-emerald-400 text-white px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow-lg transition transform hover:scale-105 w-full sm:w-auto">💾 حفظ نسخة JSON</button>
                    <label className="bg-amber-500 hover:bg-amber-400 text-white px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow-lg transition transform hover:scale-105 cursor-pointer w-full sm:w-auto">📂 استرجاع<input type="file" accept=".json" onChange={handleImportData} className="hidden" /></label>
                  </div>
                )}
              </div>


              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {[
                  { label: 'إجمالي الأطفال', value: children.length, icon: '👶', tab: 'children', permission: 'viewChildren' },
                  { label: 'الفصول الدراسية', value: classrooms.length, icon: '🏫', tab: 'classrooms', permission: 'manageClassrooms' },
                  { label: 'حاضر النهاردة', value: presentCount, icon: '✅', tab: 'attendance', permission: 'manageAttendance' },
                  { label: 'متبقي تحصيله', value: `${totalReceivableBalance} ج.م`, icon: '⏳', tab: 'fees', permission: 'viewFees' },
                ].filter((stat) => hasPermission(stat.permission)).map((stat) => (
                  <button key={stat.label} onClick={() => setActiveTab(stat.tab)} className={`text-right p-4 sm:p-5 rounded-3xl border shadow-soft transition active:scale-[0.98] hover:shadow-lift ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-indigo-100'}`}>
                    <span className="text-2xl">{stat.icon}</span>
                    <span className="block text-xl sm:text-2xl font-black text-indigo-800 mt-1">{stat.value}</span>
                    <span className="block text-xs font-bold text-slate-500 mt-0.5">{stat.label}</span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2 print:hidden">
                {hasPermission('manageAttendance') && <button onClick={() => setActiveTab('attendance')} className="min-h-[48px] px-5 rounded-full bg-indigo-600 text-white text-sm font-extrabold shadow-soft hover:bg-indigo-700 transition">📋 تسجيل حضور النهاردة</button>}
                {hasPermission('viewChildren') && <button onClick={() => setActiveTab('children')} className="min-h-[48px] px-5 rounded-full bg-amber-400 text-indigo-900 text-sm font-extrabold shadow-soft hover:bg-amber-300 transition">👶 الأطفال</button>}
                {hasPermission('viewFees') && <button onClick={() => setActiveTab('fees')} className="min-h-[48px] px-5 rounded-full bg-white border border-indigo-200 text-indigo-800 text-sm font-extrabold shadow-soft hover:bg-indigo-50 transition">💳 تحصيل الرسوم</button>}
                {hasPermission('manageActivities') && <button onClick={() => setActiveTab('activities')} className="min-h-[48px] px-5 rounded-full bg-white border border-indigo-200 text-indigo-800 text-sm font-extrabold shadow-soft hover:bg-indigo-50 transition">📅 أنشطة اليوم</button>}
              </div>

              {hasPermission('viewFees') && overdueChildren.length > 0 && (
                <button onClick={() => setActiveTab('fees')} className="w-full text-right p-4 sm:p-6 rounded-3xl border-2 shadow-soft transition active:scale-[0.99] hover:shadow-lift bg-amber-50 border-amber-200">
                  <span className="flex items-center justify-between gap-3">
                    <span className="font-extrabold text-amber-800">⚠️ رسوم متأخرة: {overdueChildren.length} طفل عليهم متبقي</span>
                    <span className="font-black text-amber-600 whitespace-nowrap">{overdueTotal} ج.م</span>
                  </span>
                  <span className="block text-xs sm:text-sm font-bold text-amber-700 mt-2 leading-6">
                    {overdueChildren.slice(0, 5).map((entry) => `${entry.child.name} (${entry.remaining} ج.م)`).join(' • ')}
                    {overdueChildren.length > 5 ? ` • و${overdueChildren.length - 5} كمان...` : ''}
                  </span>
                  <span className="block text-[11px] font-bold text-amber-500 mt-1">دوس هنا لفتح صفحة الرسوم والتحصيل</span>
                </button>
              )}

              {(hasPermission('viewAccounting') || hasPermission('viewFees')) ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                    <div className={`p-4 sm:p-6 rounded-2xl border shadow-sm hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} ${isMounted ? 'animate-slide-up opacity-0' : 'opacity-0'}`} style={{ animationDelay: '0.1s' }}>
                      <div className="flex justify-between items-center mb-2"><span className="text-sm font-bold">إجمالي الإيرادات</span><span className="text-2xl">💰</span></div>
                      <h3 className="text-2xl sm:text-3xl font-black text-emerald-500">{totalPaidRevenue} <span className="text-sm font-bold text-slate-400">ج.م</span></h3>
                    </div>
                    <div className={`p-4 sm:p-6 rounded-2xl border shadow-sm hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} ${isMounted ? 'animate-slide-up opacity-0' : 'opacity-0'}`} style={{ animationDelay: '0.2s' }}>
                      <div className="flex justify-between items-center mb-2"><span className="text-sm font-bold">إجمالي المصروفات</span><span className="text-2xl">📉</span></div>
                      <h3 className="text-2xl sm:text-3xl font-black text-rose-500">{totalExpenses} <span className="text-sm font-bold text-slate-400">ج.م</span></h3>
                    </div>
                    <div className={`p-4 sm:p-6 rounded-2xl border shadow-sm hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} ${isMounted ? 'animate-slide-up opacity-0' : 'opacity-0'}`} style={{ animationDelay: '0.3s' }}>
                      <div className="flex justify-between items-center mb-2"><span className="text-sm font-bold">صافي الربح</span><span className="text-2xl">📈</span></div>
                      <h3 className={`text-2xl sm:text-3xl font-black ${netIncome >= 0 ? 'text-indigo-500' : 'text-rose-500'}`}>{netIncome} <span className="text-sm font-bold text-slate-400">ج.م</span></h3>
                    </div>
                    <div className={`p-4 sm:p-6 rounded-2xl border shadow-sm hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} ${isMounted ? 'animate-slide-up opacity-0' : 'opacity-0'}`} style={{ animationDelay: '0.4s' }}>
                      <div className="flex justify-between items-center mb-2"><span className="text-sm font-bold">الذمم المتبقية</span><span className="text-2xl">⏳</span></div>
                      <h3 className="text-2xl sm:text-3xl font-black text-amber-500">{totalReceivableBalance} <span className="text-sm font-bold text-slate-400">ج.م</span></h3>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 mt-6 sm:mt-8">
                    <div className={`lg:col-span-2 p-4 sm:p-6 rounded-3xl border shadow-sm ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} ${isMounted ? 'animate-slide-up opacity-0' : 'opacity-0'}`} style={{ animationDelay: '0.5s' }}>
                      <h3 className="font-bold mb-6 flex items-center gap-2"><span className="w-2 h-6 bg-indigo-500 rounded-full inline-block"></span>التحليل المالي</h3>
                      <div className="h-48 sm:h-64 flex items-end justify-around gap-4 pb-4 border-b border-slate-300">
                        <div className="flex flex-col items-center w-1/4 group">
                          <span className="text-xs sm:text-sm font-bold text-emerald-500 mb-2 opacity-0 group-hover:opacity-100 transition-opacity">{totalPaidRevenue}</span>
                          <div className="w-full bg-slate-300 rounded-t-xl relative h-32 sm:h-48 flex items-end">
                            <div className={`w-full bg-emerald-500 rounded-t-xl transition-all duration-1000 ease-out ${isMounted ? 'animate-bar' : ''}`} style={{ '--target-height': `${revenueHeight}%` }}></div>
                          </div>
                          <span className="text-[10px] sm:text-xs font-bold text-slate-500 mt-2">الإيرادات</span>
                        </div>
                        <div className="flex flex-col items-center w-1/4 group">
                          <span className="text-xs sm:text-sm font-bold text-rose-500 mb-2 opacity-0 group-hover:opacity-100 transition-opacity">{totalExpenses}</span>
                          <div className="w-full bg-slate-300 rounded-t-xl relative h-32 sm:h-48 flex items-end">
                            <div className={`w-full bg-rose-500 rounded-t-xl transition-all duration-1000 ease-out ${isMounted ? 'animate-bar' : ''}`} style={{ '--target-height': `${expenseHeight}%` }}></div>
                          </div>
                          <span className="text-[10px] sm:text-xs font-bold text-slate-500 mt-2">المصروفات</span>
                        </div>
                        <div className="flex flex-col items-center w-1/4 group">
                          <span className="text-xs sm:text-sm font-bold text-indigo-500 mb-2 opacity-0 group-hover:opacity-100 transition-opacity">{netIncome}</span>
                          <div className="w-full bg-slate-300 rounded-t-xl relative h-32 sm:h-48 flex items-end">
                            <div className={`w-full ${netIncome >= 0 ? 'bg-indigo-500' : 'bg-rose-500'} rounded-t-xl transition-all duration-1000 ease-out ${isMounted ? 'animate-bar' : ''}`} style={{ '--target-height': `${netHeight}%` }}></div>
                          </div>
                          <span className="text-[10px] sm:text-xs font-bold text-slate-500 mt-2">صافي الربح</span>
                        </div>
                      </div>
                    </div>

                    <div className={`p-4 sm:p-6 rounded-3xl border shadow-sm flex flex-col justify-center ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} ${isMounted ? 'animate-slide-up opacity-0' : 'opacity-0'}`} style={{ animationDelay: '0.6s' }}>
                       <h3 className="font-bold mb-6 flex items-center gap-2"><span className="w-2 h-6 bg-emerald-500 rounded-full inline-block"></span>نسبة الحضور اليوم</h3>
                      <div className="relative w-32 h-32 sm:w-40 sm:h-40 mx-auto rounded-full flex items-center justify-center bg-slate-300" style={{ background: `conic-gradient(#10b981 ${attendancePercentage * 3.6}deg, #cbd5e1 0deg)` }}>
                        <div className={`w-24 h-24 sm:w-32 sm:h-32 rounded-full flex flex-col items-center justify-center shadow-inner ${isDarkMode ? 'bg-slate-800' : 'bg-white'}`}>
                          <span className="text-2xl sm:text-3xl font-black text-emerald-500">{attendancePercentage}%</span>
                          <span className="text-[10px] sm:text-xs font-bold text-slate-400 mt-1">حضور</span>
                        </div>
                      </div>
                      <div className="flex justify-around mt-8 text-sm">
                        <div className="text-center"><span className="block text-emerald-500 font-bold text-base sm:text-lg">{presentCount}</span><span className="text-slate-500 text-[10px] sm:text-xs">حاضر</span></div>
                        <div className="text-center"><span className="block text-rose-500 font-bold text-base sm:text-lg">{absentCount}</span><span className="text-slate-500 text-[10px] sm:text-xs">غائب</span></div>
                        <div className="text-center"><span className="block text-indigo-500 font-bold text-base sm:text-lg">{children.length}</span><span className="text-slate-500 text-[10px] sm:text-xs">إجمالي</span></div>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className={`p-10 rounded-3xl border shadow-sm flex flex-col items-center justify-center text-center space-y-4 py-20 mt-6 ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} ${isMounted ? 'animate-slide-up opacity-0' : 'opacity-0'}`}>
                  <span className="text-6xl animate-bounce">🌸</span>
                  <h3 className="text-2xl font-bold">أهلاً بك أ/ {currentUser?.name}</h3>
                  <p className="text-slate-500 max-w-md">استخدم القائمة الجانبية للوصول إلى الصفحات المسموح لك بها. نتمنى لك يوماً سعيداً!</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'children' && hasPermission('viewChildren') && (
            <div className="space-y-6">
              <div className="hidden print:block text-center mb-6 border-b-2 border-slate-800 pb-4">
                <h1 className="text-2xl font-bold">{settings.name} - تقرير بيانات الأطفال</h1>
                <p className="text-sm text-slate-500">تاريخ الطباعة: {new Date().toLocaleDateString('ar-EG')}</p>
              </div>
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:hidden">
                <h2 className="text-xl font-bold">قائمة الأطفال</h2>
                <div className="flex flex-wrap gap-2 w-full md:w-auto">
                  <input type="text" placeholder="🔍 ابحث..." value={searchChildQuery} onChange={(e) => setSearchChildQuery(e.target.value)} className={`px-4 py-2 rounded-xl text-sm border w-full sm:w-auto ${isDarkMode ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`} />
                  <button onClick={() => downloadCSV(children.map(c => ({ 'اسم الطفل': c.name, 'تاريخ الدخول': c.joinDate, 'رقم ولي الأمر': c.phone, 'الفصل': c.classroom, 'القسط': c.monthlyFee, 'المدفوع': c.paidFee })), 'بيانات_الأطفال', ['اسم الطفل', 'تاريخ الدخول', 'رقم ولي الأمر', 'الفصل', 'القسط', 'المدفوع'])} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-md transition w-full sm:w-auto">📊 تصدير</button>
                  <button onClick={() => window.print()} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-md transition w-full sm:w-auto">🖨️ طباعة</button>
                </div>
              </div>

              {hasPermission('addChild') && (
                <div className={`p-4 sm:p-6 rounded-3xl border shadow-sm print:hidden ${editingChildId ? 'border-indigo-400 bg-indigo-50/30' : isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                  <h2 className="text-lg font-bold mb-4">{editingChildId ? '✏️ تعديل بيانات الطفل' : 'إضافة طفل جديد'}</h2>
                  <form onSubmit={handleSaveChild} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                    <label className="block"><span className="block text-xs font-bold mb-1">اسم الطفل *</span><input type="text" value={newChildName} onChange={(e) => setNewChildName(e.target.value)} placeholder="اسم الطفل..." className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700 border-slate-600' : 'border-slate-300'}`} required /></label>
                    <label className="block"><span className="block text-xs font-bold mb-1">تاريخ ميلاد الطفل *</span><input type="date" value={newChildDob} onChange={(e) => setNewChildDob(e.target.value)} className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700 border-slate-600' : 'border-slate-300'}`} required /></label>
                    <label className="block"><span className="block text-xs font-bold mb-1">تاريخ الالتحاق بالحضانة *</span><input type="date" value={newChildJoinDate} onChange={(e) => setNewChildJoinDate(e.target.value)} className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700 border-slate-600' : 'border-slate-300'}`} required /></label>
                    <label className="block"><span className="block text-xs font-bold mb-1">رقم ولي الأمر (واتساب) *</span><input type="tel" value={newChildPhone} onChange={(e) => setNewChildPhone(e.target.value)} placeholder="01xxxxxxxxx" className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700 border-slate-600' : 'border-slate-300'}`} required /></label>
                    <label className="block"><span className="block text-xs font-bold mb-1">القسط الشهري (جنيه) *</span><input type="number" value={newChildMonthlyFee} onChange={(e) => setNewChildMonthlyFee(e.target.value)} placeholder="مثال: 500" className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700 border-slate-600' : 'border-slate-300'}`} required /></label>
                    <select value={newChildClassroom} onChange={(e) => setNewChildClassroom(e.target.value)} className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700 border-slate-600' : 'border-slate-300'}`}>
                      {classrooms.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                    </select>
                    <SafetyFormFields
                      safety={childSafety}
                      setSafety={setChildSafety}
                      allergies={newChildAllergies}
                      setAllergies={setNewChildAllergies}
                      bloodType={newChildBloodType}
                      setBloodType={setNewChildBloodType}
                      isDarkMode={isDarkMode}
                    />
                    <div className="flex flex-col sm:flex-row gap-2 md:col-span-4 mt-2">
                      <button type="submit" className={`flex-1 ${editingChildId ? 'bg-amber-600 hover:bg-amber-700' : 'bg-indigo-600 hover:bg-indigo-700'} text-white font-semibold px-4 py-2 rounded-xl text-sm transition`}>
                        {editingChildId ? 'تحديث البيانات ✔️' : 'إضافة الطفل ➕'}
                      </button>
                      {editingChildId && (
                        <button type="button" onClick={cancelEditChild} className="bg-slate-400 hover:bg-slate-500 text-white font-semibold px-4 py-2 rounded-xl text-sm transition">إلغاء ❌</button>
                      )}
                    </div>
                  </form>
                </div>
              )}

              {searchedChildren.length === 0 && (
                <div className={`p-10 rounded-3xl border border-dashed text-center print:hidden ${isDarkMode ? 'border-slate-600 text-slate-400' : 'border-indigo-200 text-slate-500'}`}>
                  <p className="text-4xl mb-2">👶</p>
                  <p className="font-bold">{children.length === 0 ? 'لسه ما فيش أطفال مسجلين' : 'ما لقيناش طفل بالاسم ده'}</p>
                  <p className="text-sm mt-1">{children.length === 0 ? 'أضف أول طفل من النموذج اللي فوق.' : 'جرّب اسم تاني أو امسح البحث.'}</p>
                </div>
              )}
              <div className="space-y-3 md:hidden print:hidden">
                {searchedChildren.map(child => {
                  const totalDue = calculateTotalDueFee(child);
                  const balance = totalDue - (Number(child.paidFee) || 0);
                  return (
                    <div key={child.id} className={`p-4 rounded-3xl border shadow-soft ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-indigo-100'}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-extrabold truncate">{child.name}</h3>
                          <p className="text-xs text-slate-500 mt-0.5">{child.classroom} • ولي الأمر: <span dir="ltr">{child.phone}</span></p>
                        </div>
                        {(hasPermission('viewFees') || hasPermission('viewAccounting')) && (
                          <span className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-extrabold ${balance <= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>{balance <= 0 ? 'مخالص ✔️' : `متبقي ${balance} ج.م`}</span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        <SafetyAlertBadge child={child} />
                        {child.bloodType && <span className="bg-red-50 text-red-700 px-2 py-1 rounded-full text-[11px] font-bold">فصيلة الدم: {child.bloodType}</span>}
                        {(hasPermission('viewFees') || hasPermission('viewAccounting')) && <span className="bg-indigo-50 text-indigo-800 px-2 py-1 rounded-full text-[11px] font-bold">القسط {child.monthlyFee} • المدفوع {child.paidFee}</span>}
                      </div>
                      <button onClick={() => setExpandedChildId(expandedChildId === child.id ? null : child.id)} className={`w-full min-h-[44px] rounded-2xl text-sm font-extrabold mt-3 ${isDarkMode ? 'bg-slate-700 text-slate-100' : 'bg-rose-50 text-rose-800'}`}>
                        {expandedChildId === child.id ? 'إخفاء ملف الأمان ▲' : '🛡️ ملف أمان الطفل ▼'}
                      </button>
                      {expandedChildId === child.id && <div className="mt-3"><SafetyDetails child={child} isDarkMode={isDarkMode} /></div>}
                      {(hasPermission('deleteChild') || hasPermission('addChild')) && (
                        <div className="flex gap-2 mt-3">
                          {hasPermission('addChild') && <button onClick={() => startEditChild(child)} className="flex-1 min-h-[44px] rounded-2xl bg-indigo-50 text-indigo-800 text-sm font-extrabold">✏️ تعديل</button>}
                          {hasPermission('deleteChild') && <button onClick={() => deleteChild(child.id)} className="flex-1 min-h-[44px] rounded-2xl bg-rose-50 text-rose-700 text-sm font-extrabold">🗑️ حذف</button>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className={`hidden md:block print:block rounded-3xl border shadow-sm print:border-0 print:shadow-none ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                <div className="overflow-x-auto print:overflow-visible">
                  <table className="w-full text-right border-collapse min-w-[600px]">
                    <thead>
                      <tr className={`text-xs ${isDarkMode ? 'bg-slate-700' : 'bg-slate-100'}`}>
                        <th className="p-3 sm:p-4 font-bold">اسم الطفل</th>
                        <th className="p-3 sm:p-4 font-bold">بيانات طبية 🩸</th>
                        <th className="p-3 sm:p-4 font-bold">ولي الأمر</th>
                        {(hasPermission('viewFees') || hasPermission('viewAccounting')) && (<><th className="p-3 sm:p-4 font-bold">القسط</th><th className="p-3 sm:p-4 font-bold">المستحق</th><th className="p-3 sm:p-4 font-bold">المدفوع</th><th className="p-3 sm:p-4 font-bold">المتبقي</th></>)}
                        {(hasPermission('deleteChild') || hasPermission('addChild')) && <th className="p-3 sm:p-4 font-bold text-center print:hidden">إجراءات</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                      {searchedChildren.map(child => {
                        const totalDue = calculateTotalDueFee(child);
                        const balance = totalDue - (Number(child.paidFee) || 0);
                        return (
                          <React.Fragment key={child.id}>
                          <tr className={`transition print:border-b ${isDarkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-50'}`}>
                            <td className="p-3 sm:p-4 font-semibold">{child.name}</td>
                            <td className="p-3 sm:p-4"><div className="flex flex-col items-start gap-1 text-[10px] sm:text-[11px]"><SafetyAlertBadge child={child} />{child.bloodType && <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded font-bold">فصيلة: {child.bloodType}</span>}<button onClick={() => setExpandedChildId(expandedChildId === child.id ? null : child.id)} className="text-rose-700 font-extrabold min-h-[44px] print:hidden">🛡️ ملف الأمان {expandedChildId === child.id ? '▲' : '▼'}</button></div></td>
                            <td className="p-3 sm:p-4 font-mono text-[10px] sm:text-xs">{child.phone}</td>
                            {(hasPermission('viewFees') || hasPermission('viewAccounting')) && (<><td className="p-3 sm:p-4 font-bold">{child.monthlyFee}</td><td className="p-3 sm:p-4 font-bold text-indigo-500">{totalDue}</td><td className="p-3 sm:p-4 font-bold text-emerald-500">{child.paidFee}</td><td className="p-3 sm:p-4 font-bold text-amber-500">{balance}</td></>)}
                            {(hasPermission('deleteChild') || hasPermission('addChild')) && (
                              <td className="p-3 sm:p-4 text-center print:hidden space-x-1 space-x-reverse whitespace-nowrap">
                                {hasPermission('addChild') && <button onClick={() => startEditChild(child)} className="text-indigo-600 hover:bg-indigo-50 w-11 h-11 inline-flex items-center justify-center rounded-xl transition" title="تعديل">✏️</button>}
                                {hasPermission('deleteChild') && <button onClick={() => deleteChild(child.id)} className="text-rose-600 hover:bg-rose-50 w-11 h-11 inline-flex items-center justify-center rounded-xl transition" title="حذف">🗑️</button>}
                              </td>
                            )}
                          </tr>
                          {expandedChildId === child.id && (
                            <tr className="print:hidden"><td colSpan="9" className="p-3 sm:p-4"><SafetyDetails child={child} isDarkMode={isDarkMode} /></td></tr>
                          )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'fees' && hasPermission('viewFees') && (
            <div className="space-y-6">
              <div className="hidden print:block text-center mb-6 border-b-2 border-slate-800 pb-4">
                <h1 className="text-2xl font-bold">{settings.name} - تقرير الرسوم</h1>
                <p className="text-sm text-slate-500">تاريخ الطباعة: {new Date().toLocaleDateString('ar-EG')}</p>
              </div>
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:hidden">
                <h2 className="text-xl font-bold">تحصيل الرسوم</h2>
                <div className="flex gap-2 w-full md:w-auto">
                  <button onClick={() => downloadCSV(children.map(c => ({ 'اسم الطفل': c.name, 'المستحق': calculateTotalDueFee(c), 'المدفوع': c.paidFee, 'المتبقي': calculateTotalDueFee(c) - c.paidFee })), 'تقرير_الرسوم', ['اسم الطفل', 'المستحق', 'المدفوع', 'المتبقي'])} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-md flex-1 md:flex-none">📊 تصدير</button>
                  <button onClick={() => window.print()} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-md flex-1 md:flex-none">🖨️ طباعة</button>
                </div>
              </div>
              {children.length === 0 && (
                <div className={`p-10 rounded-3xl border border-dashed text-center print:hidden ${isDarkMode ? 'border-slate-600 text-slate-400' : 'border-indigo-200 text-slate-500'}`}>
                  <p className="text-4xl mb-2">💳</p><p className="font-bold">لسه ما فيش أطفال</p>
                  <p className="text-sm mt-1">أضف الأطفال الأول من قسم الأطفال، وبعدين حصّل الرسوم من هنا.</p>
                </div>
              )}
              <div className="space-y-3 md:hidden print:hidden">
                {children.map(child => {
                  const totalDue = calculateTotalDueFee(child);
                  const balance = totalDue - (Number(child.paidFee) || 0);
                  return (
                    <div key={child.id} className={`p-4 rounded-3xl border shadow-soft ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-indigo-100'}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-extrabold truncate">{child.name}</h3>
                          <p className="text-xs text-slate-500 mt-0.5">القسط {child.monthlyFee} • المستحق {totalDue} • المدفوع {child.paidFee} ج.م</p>
                        </div>
                        <span className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-extrabold ${balance <= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>{balance <= 0 ? 'مخالص ✔️' : `متبقي ${balance} ج.م`}</span>
                      </div>
                      {hasPermission('collectFees') && balance > 0 && (
                        <div className="flex gap-2 mt-3">
                          <button onClick={() => { const pay = prompt(`مبلغ التحصيل لـ ${child.name}:`); if (pay) handlePaymentUpdate(child.id, pay); }} className="flex-1 min-h-[48px] rounded-2xl bg-indigo-600 text-white text-sm font-extrabold shadow-soft">تحصيل 💳</button>
                          <button onClick={() => sendWhatsApp(child, balance)} className="flex-1 min-h-[48px] rounded-2xl bg-green-500 text-white text-sm font-extrabold shadow-soft">واتساب 💬</button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className={`hidden md:block print:block rounded-3xl border shadow-sm print:border-0 print:shadow-none ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                <div className="overflow-x-auto print:overflow-visible">
                  <table className="w-full text-right border-collapse min-w-[600px]">
                    <thead><tr className={`text-xs ${isDarkMode ? 'bg-slate-700' : 'bg-slate-100'}`}><th className="p-3 sm:p-4 font-bold">اسم الطفل</th><th className="p-3 sm:p-4 font-bold">القسط</th><th className="p-3 sm:p-4 font-bold">المستحق</th><th className="p-3 sm:p-4 font-bold">المدفوع</th><th className="p-3 sm:p-4 font-bold">المتبقي</th>{hasPermission('collectFees') && <th className="p-3 sm:p-4 font-bold text-center print:hidden">إجراءات</th>}</tr></thead>
                    <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                      {children.map(child => {
                        const totalDue = calculateTotalDueFee(child);
                        const balance = totalDue - (Number(child.paidFee) || 0);
                        return (
                          <tr key={child.id} className={`transition print:border-b ${isDarkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-50'}`}>
                            <td className="p-3 sm:p-4 font-semibold">{child.name}</td><td className="p-3 sm:p-4 font-bold">{child.monthlyFee}</td><td className="p-3 sm:p-4 font-bold text-indigo-500">{totalDue}</td><td className="p-3 sm:p-4 font-bold text-emerald-500">{child.paidFee}</td>
                            <td className="p-3 sm:p-4"><span className={`px-2 py-1 rounded-full text-[10px] sm:text-xs font-bold ${balance <= 0 ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600'}`}>{balance <= 0 ? 'مخالص ✔️' : `${balance} متبقي`}</span></td>
                            {hasPermission('collectFees') && (
                              <td className="p-3 sm:p-4 text-center print:hidden space-x-1 sm:space-x-2 space-x-reverse whitespace-nowrap">
                                {balance > 0 ? (<><button onClick={() => { const pay = prompt(`مبلغ التحصيل لـ ${child.name}:`); if (pay) handlePaymentUpdate(child.id, pay); }} className="bg-indigo-600 text-white px-2 sm:px-3 py-1.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold">تحصيل 💳</button><button onClick={() => sendWhatsApp(child, balance)} className="bg-green-500 text-white px-2 sm:px-3 py-1.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold">واتساب 💬</button></>) : (<span className="text-xs text-slate-400">لا يوجد</span>)}
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'accounting' && hasPermission('viewAccounting') && (
            <div className="space-y-6">
              <div className="hidden print:block text-center mb-6 border-b-2 border-slate-800 pb-4">
                <h1 className="text-2xl font-bold">{settings.name} - التقرير المالي</h1>
                <p className="text-sm text-slate-500">تاريخ الطباعة: {new Date().toLocaleDateString('ar-EG')}</p>
              </div>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 print:hidden">
                <h2 className="text-xl font-bold">الإيرادات والمصروفات</h2>
                <div className="flex gap-2 w-full sm:w-auto">
                  <button onClick={() => downloadCSV([...revenues.map(r => ({ 'النوع': 'إيراد', 'التاريخ': r.date, 'البيان': r.title, 'المبلغ': r.amount })), ...expenses.map(e => ({ 'النوع': 'مصروف', 'التاريخ': e.date, 'البيان': e.title, 'المبلغ': e.amount }))], 'التقرير_المالي', ['النوع', 'التاريخ', 'البيان', 'المبلغ'])} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-md flex-1 sm:flex-none">📊 تصدير</button>
                  <button onClick={() => window.print()} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-md flex-1 sm:flex-none">🖨️ طباعة</button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className={`p-4 sm:p-5 rounded-2xl border shadow-sm print:border-slate-800 print:rounded-none ${isDarkMode ? 'bg-slate-800' : 'bg-white'}`}><span className="text-xs font-semibold">إجمالي الإيرادات</span><h3 className="text-xl sm:text-2xl font-bold text-emerald-500 print:text-black">{totalPaidRevenue}</h3></div>
                <div className={`p-4 sm:p-5 rounded-2xl border shadow-sm print:border-slate-800 print:rounded-none ${isDarkMode ? 'bg-slate-800' : 'bg-white'}`}><span className="text-xs font-semibold">إجمالي المصروفات</span><h3 className="text-xl sm:text-2xl font-bold text-rose-500 print:text-black">{totalExpenses}</h3></div>
                <div className={`p-4 sm:p-5 rounded-2xl border shadow-sm print:border-slate-800 print:rounded-none ${isDarkMode ? 'bg-slate-800' : 'bg-white'}`}><span className="text-xs font-semibold">صافي الربح</span><h3 className={`text-xl sm:text-2xl font-bold print:text-black ${netIncome >= 0 ? 'text-indigo-500' : 'text-rose-500'}`}>{netIncome}</h3></div>
              </div>
              <div className={`rounded-3xl border shadow-sm mt-6 print:border-0 ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                <div className="p-3 sm:p-4 bg-emerald-50 border-b print:bg-transparent"><h4 className="font-bold text-emerald-800 text-sm print:text-black">سجل الإيرادات</h4></div>
                <div className="overflow-x-auto print:overflow-visible">
                  <table className="w-full text-right border-collapse sm:min-w-[400px]">
                    <thead><tr className={`text-xs ${isDarkMode ? 'bg-slate-700' : 'bg-slate-100'}`}><th className="p-3 sm:p-4 font-bold">التاريخ</th><th className="p-3 sm:p-4 font-bold">البيان</th><th className="p-3 sm:p-4 font-bold">المبلغ</th><th className="p-3 sm:p-4 text-center print:hidden">حذف</th></tr></thead>
                    <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                      {revenues.length === 0 && (<tr><td colSpan="4" className="p-8 text-center text-slate-400 font-semibold">لسه ما فيش إيرادات مسجلة.</td></tr>)}
                      {revenues.map(rev => (<tr key={rev.id} className="print:border-b"><td className="p-3 sm:p-4 font-mono text-[10px] sm:text-xs">{rev.date}</td><td className="p-3 sm:p-4 font-semibold">{rev.title}</td><td className="p-3 sm:p-4 font-bold text-emerald-500 print:text-black">{rev.amount}</td><td className="p-3 sm:p-4 text-center print:hidden"><button onClick={() => deleteRevenue(rev.id)} className="text-rose-600 w-11 h-11 inline-flex items-center justify-center rounded-xl hover:bg-rose-50">🗑️</button></td></tr>))}
                    </tbody>
                  </table>
                </div>
              </div>
              {hasPermission('addExpense') && (
                <div className={`p-4 sm:p-6 rounded-3xl border shadow-sm print:hidden mt-6 ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                  <h3 className="text-lg font-bold mb-3">تسجيل مصروف جديد</h3>
                  <form onSubmit={handleAddExpense} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <input type="text" value={newExpenseTitle} onChange={(e) => setNewExpenseTitle(e.target.value)} placeholder="بيان المصروف..." className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700 border-slate-600' : 'border-slate-300'}`} required />
                    <input type="number" value={newExpenseAmount} onChange={(e) => setNewExpenseAmount(e.target.value)} placeholder="المبلغ..." className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700 border-slate-600' : 'border-slate-300'}`} required />
                    <select value={newExpenseCategory} onChange={(e) => setNewExpenseCategory(e.target.value)} className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700 border-slate-600' : 'border-slate-300'}`}><option value="أجور ورواتب">أجور ورواتب</option><option value="إيجار ومرافق">إيجار ومرافق</option><option value="مستلزمات تعليمية">مستلزمات تعليمية</option><option value="صيانة وتشغيل">صيانة وتشغيل</option></select>
                    <button type="submit" className="bg-rose-600 hover:bg-rose-700 text-white font-semibold px-4 py-2 rounded-xl text-sm w-full">إضافة مصروف ➕</button>
                  </form>
                </div>
              )}
              <div className={`rounded-3xl border shadow-sm mt-6 print:border-0 ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                <div className="p-3 sm:p-4 bg-rose-50 border-b print:bg-transparent"><h4 className="font-bold text-rose-800 text-sm print:text-black">سجل المصروفات</h4></div>
                <div className="overflow-x-auto print:overflow-visible">
                  <table className="w-full text-right border-collapse sm:min-w-[400px]">
                    <thead><tr className={`text-xs ${isDarkMode ? 'bg-slate-700' : 'bg-slate-100'}`}><th className="p-3 sm:p-4 font-bold">التاريخ</th><th className="p-3 sm:p-4 font-bold">البيان</th><th className="p-3 sm:p-4 font-bold">المبلغ</th><th className="p-3 sm:p-4 text-center print:hidden">حذف</th></tr></thead>
                    <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                      {expenses.length === 0 && (<tr><td colSpan="4" className="p-8 text-center text-slate-400 font-semibold">لسه ما فيش مصروفات مسجلة.</td></tr>)}
                      {expenses.map(exp => (<tr key={exp.id} className="print:border-b"><td className="p-3 sm:p-4 font-mono text-[10px] sm:text-xs">{exp.date}</td><td className="p-3 sm:p-4 font-semibold">{exp.title}</td><td className="p-3 sm:p-4 font-bold text-rose-500 print:text-black">{exp.amount}</td><td className="p-3 sm:p-4 text-center print:hidden"><button onClick={() => deleteExpense(exp.id)} className="text-rose-600 w-11 h-11 inline-flex items-center justify-center rounded-xl hover:bg-rose-50">🗑️</button></td></tr>))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'attendance' && hasPermission('manageAttendance') && (
            <div className="space-y-6">
              <div className="hidden print:block text-center mb-6 border-b-2 border-slate-800 pb-4">
                <h1 className="text-2xl font-bold">{settings.name} - تقرير الحضور اليومي</h1>
                <p className="text-sm text-slate-500">تاريخ الطباعة: {new Date().toLocaleDateString('ar-EG')}</p>
              </div>
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:hidden">
                <h2 className="text-xl font-bold">سجل الحضور</h2>
                <div className="flex flex-wrap gap-2 w-full md:w-auto">
                  <input type="text" placeholder="🔍 بحث..." value={attendanceSearchQuery} onChange={(e) => setAttendanceSearchQuery(e.target.value)} className={`px-4 py-2 rounded-xl text-sm border w-full sm:w-auto ${isDarkMode ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`} />
                  <select value={attendanceFilterClassroom} onChange={(e) => setAttendanceFilterClassroom(e.target.value)} className={`px-4 py-2 rounded-xl text-sm border w-full sm:w-auto ${isDarkMode ? 'bg-slate-700 border-slate-600' : 'bg-white border-slate-300'}`}>
                    <option value="all">كل الفصول</option>
                    {classrooms.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                  </select>
                  <button onClick={() => window.print()} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-md w-full sm:w-auto">🖨️ طباعة</button>
                </div>
              </div>
              <div className="space-y-3 md:hidden print:hidden">
                {attendanceDisplayChildren.length === 0 ? (
                  <div className={`p-10 rounded-3xl border border-dashed text-center ${isDarkMode ? 'border-slate-600 text-slate-400' : 'border-indigo-200 text-slate-500'}`}>
                    <p className="text-4xl mb-2">📋</p><p className="font-bold">لا يوجد أطفال مطابقين</p>
                    <p className="text-sm mt-1">غيّر البحث أو اختر فصل تاني.</p>
                  </div>
                ) : attendanceDisplayChildren.map(child => (
                  <div key={child.id} className={`p-4 rounded-3xl border shadow-soft ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-indigo-100'}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-extrabold truncate">{child.name}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">{child.classroom}{child.checkIn ? ` • ${child.checkIn}` : ''}</p>
                      </div>
                      <span className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-extrabold ${child.status === 'present' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{child.status === 'present' ? 'حاضر ✔️' : 'غائب ✖️'}</span>
                    </div>
                    <div className="flex gap-2 mt-3">
                      <button onClick={() => handleStatusChange(child.id, 'present')} className={`flex-1 min-h-[48px] rounded-2xl text-sm font-extrabold transition ${child.status === 'present' ? 'bg-emerald-500 text-white shadow-soft' : 'bg-emerald-50 text-emerald-700'}`}>حاضر ✔️</button>
                      <button onClick={() => handleStatusChange(child.id, 'absent')} className={`flex-1 min-h-[48px] rounded-2xl text-sm font-extrabold transition ${child.status === 'absent' ? 'bg-rose-500 text-white shadow-soft' : 'bg-rose-50 text-rose-700'}`}>غائب ✖️</button>
                    </div>
                  </div>
                ))}
              </div>
              <div className={`hidden md:block print:block rounded-3xl border shadow-sm print:border-0 ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                <div className="overflow-x-auto print:overflow-visible">
                  <table className="w-full text-right border-collapse min-w-[500px]">
                    <thead><tr className={`text-xs ${isDarkMode ? 'bg-slate-700' : 'bg-slate-100'}`}><th className="p-3 sm:p-4 font-bold">الطفل</th><th className="p-3 sm:p-4 font-bold">الفصل</th><th className="p-3 sm:p-4 font-bold">الحالة</th><th className="p-3 sm:p-4 font-bold">الوقت</th><th className="p-3 sm:p-4 text-center print:hidden">التحكم</th></tr></thead>
                    <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                      {attendanceDisplayChildren.length === 0 ? (
                        <tr><td colSpan="5" className="p-8 text-center text-slate-400">لا يوجد أطفال مطابقين.</td></tr>
                      ) : (
                        attendanceDisplayChildren.map(child => (
                          <tr key={child.id} className="print:border-b">
                            <td className="p-3 sm:p-4 font-semibold">{child.name}</td><td className="p-3 sm:p-4 text-[10px] sm:text-xs">{child.classroom}</td>
                            <td className={`p-3 sm:p-4 font-bold ${child.status === 'present' ? 'text-emerald-500' : 'text-rose-500'}`}>{child.status === 'present' ? 'حاضر ✔️' : 'غائب ✖️'}</td>
                            <td className="p-3 sm:p-4 text-[10px] sm:text-xs">{child.checkIn}</td>
                            <td className="p-3 sm:p-4 text-center space-x-1 sm:space-x-2 print:hidden whitespace-nowrap">
                              <button onClick={() => handleStatusChange(child.id, 'present')} className={`px-2 sm:px-3 py-1 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold ${child.status === 'present' ? 'bg-emerald-500 text-white' : 'bg-slate-200'}`}>حاضر ✔️</button>
                              <button onClick={() => handleStatusChange(child.id, 'absent')} className={`px-2 sm:px-3 py-1 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold ${child.status === 'absent' ? 'bg-rose-500 text-white' : 'bg-slate-200'}`}>غائب ✖️</button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'reports' && hasPermission('viewReports') && (
            <div className="space-y-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center print:hidden gap-4">
                <div><h2 className="text-xl font-bold">التقارير الشاملة</h2><p className="text-xs sm:text-sm text-slate-500 mt-1">فلتر بالفترة والفصل والطالب.</p></div>
                <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                  <button onClick={() => { setReportFromDate(''); setReportToDate(''); setReportChildId('all'); setReportClassroom('all'); }} className="bg-slate-500 hover:bg-slate-600 text-white px-4 py-2.5 rounded-xl text-sm font-bold w-full sm:w-auto">🔄 إعادة تعيين</button>
                  <button onClick={() => window.print()} className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-md w-full sm:w-auto">🖨️ طباعة / PDF</button>
                </div>
              </div>

              <div className={`p-4 rounded-2xl border shadow-sm print:hidden flex flex-col sm:flex-row flex-wrap gap-4 items-end ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                <div className="flex flex-col gap-1 w-full sm:w-auto"><label className="text-xs font-bold">من تاريخ</label><input type="date" value={reportFromDate} onChange={(e) => setReportFromDate(e.target.value)} className={`px-3 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700' : 'border-slate-300'}`} /></div>
                <div className="flex flex-col gap-1 w-full sm:w-auto"><label className="text-xs font-bold">إلى تاريخ</label><input type="date" value={reportToDate} onChange={(e) => setReportToDate(e.target.value)} className={`px-3 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700' : 'border-slate-300'}`} /></div>
                <div className="flex flex-col gap-1 w-full sm:w-auto"><label className="text-xs font-bold">الفصل</label><select value={reportClassroom} onChange={(e) => { setReportClassroom(e.target.value); setReportChildId('all'); }} className={`px-3 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700' : 'border-slate-300'}`}><option value="all">كل الفصول</option>{[...new Set(children.map(c => c.classroom))].map((cls, idx) => (<option key={idx} value={cls}>{cls}</option>))}</select></div>
                <div className="flex flex-col gap-1 w-full sm:w-auto"><label className="text-xs font-bold">الطالب</label><select value={reportChildId} onChange={(e) => setReportChildId(e.target.value)} className={`px-3 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700' : 'border-slate-300'}`}><option value="all">كل الطلاب</option>{childrenForFilter.map(c => (<option key={c.id} value={c.id}>{c.name}</option>))}</select></div>
              </div>

              <div className="bg-white p-4 sm:p-8 rounded-3xl border shadow-sm print:border-0 print:shadow-none text-slate-900">
                <div className="text-center mb-8 border-b-2 border-slate-800 pb-4">
                  <h1 className="text-xl sm:text-2xl font-bold">{settings.name}</h1>
                  <div className="mt-2 text-xs sm:text-sm space-y-1">
                    <p className="font-bold text-indigo-700">الفترة: {reportFromDate || reportToDate ? `من ${reportFromDate || 'البداية'} إلى ${reportToDate || 'الآن'}` : 'كل الفترات'}</p>
                    {reportClassroom !== 'all' && <p className="font-bold text-indigo-700">الفصل: {reportClassroom}</p>}
                    {reportChildId !== 'all' && <p className="font-bold text-indigo-700">الطالب: {children.find(c => String(c.id) === String(reportChildId))?.name}</p>}
                  </div>
                </div>
                <div className="mb-10">
                  <h2 className="text-base sm:text-lg font-bold bg-indigo-50 p-2 mb-4 print:bg-transparent print:border-b">1. التقرير المالي</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4 mb-4">
                    <div className="border p-3 rounded-xl text-center print:bg-transparent"><span className="text-xs sm:text-sm font-bold">الإيرادات</span><span className="block text-lg sm:text-xl font-bold text-emerald-700">{filteredTotalRevenue}</span></div>
                    <div className="border p-3 rounded-xl text-center print:bg-transparent"><span className="text-xs sm:text-sm font-bold">المصروفات</span><span className="block text-lg sm:text-xl font-bold text-rose-700">{filteredTotalExpenses}</span></div>
                    <div className="border p-3 rounded-xl text-center print:bg-transparent"><span className="text-xs sm:text-sm font-bold">صافي الربح</span><span className="block text-lg sm:text-xl font-bold text-indigo-700">{filteredNetIncome}</span></div>
                  </div>
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold bg-indigo-50 p-2 mb-4 print:bg-transparent print:border-b">2. تقرير الحضور والغياب</h2>
                  <div className="overflow-x-auto print:overflow-visible">
                    <table className="w-full text-right border-collapse border border-slate-300 sm:min-w-[400px]">
                      <thead><tr className="bg-slate-100 text-xs sm:text-sm"><th className="p-2 border">التاريخ</th><th className="p-2 border">الطفل</th><th className="p-2 border">الفصل</th><th className="p-2 border">الحالة</th></tr></thead>
                      <tbody className="text-xs sm:text-sm">
                        {filteredLogs.map(log => {
                          const childInfo = children.find(c => String(c.id) === String(log.childId));
                          return (<tr key={log.id}><td className="p-2 border">{log.date}</td><td className="p-2 border font-bold">{childInfo?.name}</td><td className="p-2 border">{childInfo?.classroom}</td><td className={`p-2 border font-bold ${log.status === 'present' ? 'text-emerald-600' : 'text-rose-600'}`}>{log.status === 'present' ? 'حاضر' : 'غائب'}</td></tr>);
                        })}
                        {filteredLogs.length === 0 && (<tr><td colSpan="4" className="p-4 text-center">لا توجد سجلات مطابقة.</td></tr>)}
                      </tbody>
                    </table>
                  </div>
                </div>
                <div className="mt-10">
                  <h2 className="text-base sm:text-lg font-bold bg-indigo-50 p-2 mb-4 print:bg-transparent print:border-b">3. تقرير الحضور الشهري - {reportMonth}</h2>
                  <div className="flex flex-col sm:flex-row gap-3 items-end mb-4 print:hidden">
                    <div className="flex flex-col gap-1 w-full sm:w-auto">
                      <label className="text-xs font-bold">الشهر</label>
                      <input type="month" value={reportMonth} onChange={(e) => setReportMonth(e.target.value)} className="min-h-[44px] px-3 py-2 border border-slate-300 rounded-xl text-sm w-full" />
                    </div>
                    <p className="text-xs text-slate-500 font-bold pb-2">بيتحسب من سجل الحضور، وبيتفلتر بالفصل المختار فوق لو اخترت فصل معين.</p>
                  </div>
                  <div className="overflow-x-auto print:overflow-visible">
                    <table className="w-full text-right border-collapse border border-slate-300 sm:min-w-[480px]">
                      <thead><tr className="bg-slate-100 text-xs sm:text-sm"><th className="p-2 border">الطفل</th><th className="p-2 border">الفصل</th><th className="p-2 border">أيام الحضور</th><th className="p-2 border">أيام الغياب</th><th className="p-2 border">نسبة الحضور</th></tr></thead>
                      <tbody className="text-xs sm:text-sm">
                        {monthlyAttendanceRows.map((row) => (
                          <tr key={row.child.id}>
                            <td className="p-2 border font-bold">{row.child.name}</td>
                            <td className="p-2 border">{row.child.classroom || '-'}</td>
                            <td className="p-2 border font-bold text-emerald-600">{row.present}</td>
                            <td className="p-2 border font-bold text-rose-600">{row.absent}</td>
                            <td className="p-2 border font-bold">{row.percentage === null ? 'لا توجد سجلات' : `${row.percentage}%`}</td>
                          </tr>
                        ))}
                        {monthlyAttendanceRows.length === 0 && (<tr><td colSpan="5" className="p-4 text-center">لا يوجد أطفال مطابقين للفلتر.</td></tr>)}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'dailyReports' && hasPermission('dailyReports') && (
            <DailyReportsTab
              isDarkMode={isDarkMode}
              children={children}
              classrooms={classrooms}
              dailyReports={dailyReports}
              currentUserName={currentUser?.name || ''}
              onSaveReport={handleSaveDailyReport}
              onDeleteReport={deleteDailyReport}
              onSendWhatsApp={sendDailyReportWhatsApp}
            />
          )}

          {activeTab === 'staff' && hasPermission('staff') && (
            <StaffTab
              isDarkMode={isDarkMode}
              staff={staff}
              salaryPayments={salaryPayments}
              onSaveStaff={handleSaveStaff}
              onDeleteStaff={deleteStaff}
              onPaySalary={handlePaySalary}
              onDeleteSalaryPayment={deleteSalaryPayment}
            />
          )}

          {activeTab === 'classrooms' && hasPermission('manageClassrooms') && (
            <ClassroomsTab
              isDarkMode={isDarkMode}
              hasPermission={hasPermission}
              classrooms={classrooms}
              newClassroomName={newClassroomName}
              setNewClassroomName={setNewClassroomName}
              newClassroomSupervisor={newClassroomSupervisor}
              setNewClassroomSupervisor={setNewClassroomSupervisor}
              newClassroomAge={newClassroomAge}
              setNewClassroomAge={setNewClassroomAge}
              handleAddClassroom={handleAddClassroom}
              deleteClassroom={deleteClassroom}
            />
          )}

          {activeTab === 'videos' && hasPermission('manageVideos') && (
            <VideosTab
              isDarkMode={isDarkMode}
              videos={videos}
              newVideoTitle={newVideoTitle}
              setNewVideoTitle={setNewVideoTitle}
              newVideoUrl={newVideoUrl}
              setNewVideoUrl={setNewVideoUrl}
              newVideoCategory={newVideoCategory}
              setNewVideoCategory={setNewVideoCategory}
              handleAddVideo={handleAddVideo}
              deleteVideo={deleteVideo}
            />
          )}

          {activeTab === 'activities' && hasPermission('manageActivities') && (
            <ActivitiesTab
              isDarkMode={isDarkMode}
              activities={activities}
              newActivityTitle={newActivityTitle}
              setNewActivityTitle={setNewActivityTitle}
              newActivityCategory={newActivityCategory}
              setNewActivityCategory={setNewActivityCategory}
              newActivityTime={newActivityTime}
              setNewActivityTime={setNewActivityTime}
              handleAddActivity={handleAddActivity}
              deleteActivity={deleteActivity}
            />
          )}

          {activeTab === 'permissions' && hasPermission('manageUsers') && (
            <div className="space-y-6 print:hidden">
              <div className={`p-4 sm:p-6 rounded-3xl border shadow-sm ${editingUserId ? 'border-amber-400 bg-amber-50/30' : isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                <h2 className="text-lg sm:text-xl font-bold mb-4">{editingUserId ? '✏️ تعديل بيانات المستخدم' : 'إدارة الصلاحيات والمستخدمين'}</h2>
                
                <div className="flex flex-col md:flex-row gap-6 mb-6">
                  <div className={`w-full md:w-1/3 border-b md:border-b-0 md:border-l pb-4 md:pb-0 md:pl-4 ${isDarkMode ? 'border-slate-700' : 'border-slate-100'}`}>
                    <h3 className="font-bold mb-3 text-sm">اختر المستخدم:</h3>
                    <div className="space-y-2">
                      {users.map(u => (
                        <button key={u.id} onClick={() => setSelectedUserId(u.id)} className={`w-full text-right px-4 py-3 rounded-xl transition border ${selectedUserId === u.id ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : `hover:bg-slate-100 ${isDarkMode ? 'border-slate-600' : 'bg-white border-slate-200'}`}`}>
                          <div className="flex justify-between items-center">
                            <span className="block font-bold text-sm">{u.name}</span>
                            <div className="flex gap-1">
                              <button onClick={(e) => { e.stopPropagation(); startEditUser(u); }} className="w-10 h-10 inline-flex items-center justify-center text-indigo-600 hover:bg-indigo-100 rounded-xl text-sm">✏️</button>
                              {u.role !== 'admin' && <button onClick={(e) => { e.stopPropagation(); deleteUser(u.id); }} className="w-10 h-10 inline-flex items-center justify-center text-rose-600 hover:bg-rose-100 rounded-xl text-sm">🗑️</button>}
                            </div>
                          </div>
                          <span className="text-xs">{u.roleLabel}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="w-full md:w-2/3 overflow-x-auto">
                    {selectedUserId ? (
                      <div className={`border rounded-xl min-w-[300px] ${isDarkMode ? 'border-slate-600' : 'border-slate-200'}`}>
                        <table className="w-full text-right">
                          <thead><tr className={`text-xs sm:text-sm ${isDarkMode ? 'bg-slate-700' : 'bg-slate-50'}`}><th className="p-2 sm:p-3">الصلاحية</th><th className="p-2 sm:p-3 text-center">السماح</th></tr></thead>
                          <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                            {PERMISSION_LIST.map(perm => {
                              const user = users.find(u => u.id === selectedUserId);
                              const isAdmin = user?.role === 'admin';
                              const isAllowed = isAdmin ? true : (userPermissions[selectedUserId]?.[perm.key] ?? DEFAULT_ROLE_PERMISSIONS[user?.role]?.[perm.key]);
                              return (
                                <tr key={perm.key}><td className="p-2 sm:p-3">{perm.label}</td><td className="p-2 sm:p-3 text-center"><input type="checkbox" checked={isAllowed} onChange={() => toggleUserPermission(selectedUserId, perm.key)} disabled={isAdmin} className="w-6 h-6 accent-indigo-600" /></td></tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    ) : (<div className="text-center text-slate-400 py-10">اختر مستخدم من القائمة</div>)}
                  </div>
                </div>

                <div className={`p-4 rounded-xl border ${isDarkMode ? 'border-slate-600 bg-slate-700' : 'border-slate-200 bg-slate-50'}`}>
                  <h3 className="text-base sm:text-lg font-bold mb-3">{editingUserId ? 'تحديث بيانات المستخدم' : 'إضافة مستخدم جديد'}</h3>
                  <form onSubmit={handleSaveUser} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="الاسم الكامل..." className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-800 border-slate-600' : 'border-slate-300'}`} required />
                    <input type={firebaseMode ? 'email' : 'text'} value={newUsername} onChange={(e) => setNewUsername(e.target.value)} placeholder={firebaseMode ? 'البريد الإلكتروني...' : 'اسم المستخدم...'} disabled={firebaseMode && Boolean(editingUserId)} className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-800 border-slate-600' : 'border-slate-300'}`} required />
                    {firebaseMode && editingUserId ? (
                      <button type="button" onClick={() => handleResetUserPassword(users.find(u => u.id === editingUserId))} className="px-4 py-2 border border-indigo-300 text-indigo-700 rounded-xl text-sm w-full">ابعت رابط إعادة تعيين كلمة المرور 📧</button>
                    ) : (
                      <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" placeholder={editingUserId ? "كلمة مرور جديدة (سيبها فاضية لو مش هتغيّرها)..." : "كلمة المرور (8 حروف على الأقل)..."} className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-800 border-slate-600' : 'border-slate-300'}`} />
                    )}
                    <div className="flex flex-col sm:flex-row gap-2">
                      <select value={newRole} onChange={(e) => setNewRole(e.target.value)} className={`flex-1 px-3 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-800 border-slate-600' : 'border-slate-300'}`}><option value="admin">مدير النظام</option><option value="teacher">معلمة</option><option value="accountant">محاسب</option></select>
                      <button type="submit" className={`${editingUserId ? 'bg-amber-600 hover:bg-amber-700' : 'bg-indigo-600 hover:bg-indigo-700'} text-white font-semibold px-4 py-2 rounded-xl text-sm transition w-full sm:w-auto`}>{editingUserId ? 'تحديث ✔️' : 'إضافة ➕'}</button>
                      {editingUserId && (
                        <button type="button" onClick={cancelEditUser} className="bg-slate-400 hover:bg-slate-500 text-white font-semibold px-4 py-2 rounded-xl text-sm transition w-full sm:w-auto">إلغاء ❌</button>
                      )}
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'settings' && hasPermission('manageSettings') && (
            <div className="space-y-6 print:hidden animate-slide-up">
              <div className={`p-4 sm:p-6 rounded-3xl border shadow-sm max-w-2xl mx-auto ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                <h2 className="text-lg sm:text-xl font-bold mb-6 flex items-center gap-2"><span className="w-2 h-6 bg-indigo-500 rounded-full inline-block"></span> الإعدادات الأساسية للمؤسسة</h2>
                
                <div className="space-y-5">
                  <div>
                    <label className="block text-sm font-bold mb-2">اسم المؤسسة / الحضانة</label>
                    <input 
                      type="text" 
                      value={settings.name} 
                      onChange={(e) => updateSettings({ ...settings, name: e.target.value })} 
                      className={`w-full px-4 py-3 border rounded-xl text-sm ${isDarkMode ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`} 
                      placeholder="اكتب اسم الحضانة هنا..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold mb-2">الوصف / العنوان الفرعي</label>
                    <input 
                      type="text" 
                      value={settings.subTitle} 
                      onChange={(e) => updateSettings({ ...settings, subTitle: e.target.value })} 
                      className={`w-full px-4 py-3 border rounded-xl text-sm ${isDarkMode ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`} 
                      placeholder="مثال: نظام الإدارة المالي والإداري..."
                    />
                  </div>

                  <div className="border-t pt-5 mt-5 border-slate-200 dark:border-slate-700">
                    <label className="block text-sm font-bold mb-2">شعار المؤسسة (اللوجو)</label>
                    <div className="flex flex-col sm:flex-row items-center gap-6">
                      <div className={`w-24 h-24 rounded-2xl border-2 border-dashed flex items-center justify-center overflow-hidden shrink-0 ${isDarkMode ? 'border-slate-600 bg-slate-700' : 'border-slate-300 bg-slate-50'}`}>
                        {settings.logo ? (
                          <img src={settings.logo} alt="Logo Preview" className="w-full h-full object-contain" />
                        ) : (
                          <span className="text-xs text-slate-400 text-center">لا يوجد<br/>صورة</span>
                        )}
                      </div>
                      
                      <div className="flex-1 w-full">
                        <input 
                          type="file" 
                          accept="image/*" 
                          onChange={handleLogoUpload} 
                          className="block w-full text-sm text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 transition cursor-pointer"
                        />
                        <p className="text-[10px] sm:text-xs text-slate-400 mt-2">يفضل أن تكون الصورة مربعة وبخلفية شفافة (PNG) لأفضل شكل.</p>
                        {settings.logo && (
                          <button onClick={() => updateSettings({...settings, logo: null})} className="text-rose-500 text-xs font-bold mt-2 hover:underline">مسح الصورة الحالية 🗑️</button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      <BottomNav isDarkMode={isDarkMode} activeTab={activeTab} setActiveTab={setActiveTab} hasPermission={hasPermission} />

      {receiptData && (
        <ReceiptModal
          settings={settings}
          receiptData={receiptData}
          printReceipt={printReceipt}
          onClose={() => setReceiptData(null)}
        />
      )}

    </div>
  );
}
