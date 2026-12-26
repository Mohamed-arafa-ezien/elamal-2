import React, { useState, useEffect, useRef } from 'react';
import { DEFAULT_ROLE_PERMISSIONS } from './lib/permissions.js';
import { calculateTotalDueFee } from './lib/fees.js';
import { downloadCSV } from './lib/csv.js';
import { cleanEgyptPhone } from './lib/whatsapp.js';
import { financeTotals, attendanceSummary, overdueFees, monthlyAttendance, filterReportData, attendanceIndicators, monthlyAttendanceGrid } from './lib/stats.js';
import { loadLocalCollection, SEED_CHILDREN, SEED_REVENUES, SEED_EXPENSES, SEED_CLASSROOMS, SEED_VIDEOS, SEED_ACTIVITIES, seedAttendanceLogs } from './lib/localData.js';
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
import { EMPTY_SAFETY, safetyFromChild, safetyToChildFields } from './components/ChildSafety.jsx';
import DashboardTab from './components/DashboardTab.jsx';
import ChildrenTab from './components/ChildrenTab.jsx';
import FeesTab from './components/FeesTab.jsx';
import AccountingTab from './components/AccountingTab.jsx';
import AttendanceTab from './components/AttendanceTab.jsx';
import ReportsTab from './components/ReportsTab.jsx';
import PermissionsTab from './components/PermissionsTab.jsx';
import SettingsTab from './components/SettingsTab.jsx';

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

  const [attendanceLogs, setAttendanceLogs] = useState(() => loadLocalCollection(firebaseMode, 'nursery_attendance_logs', seedAttendanceLogs()));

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

  const [children, setChildren] = useState(() => loadLocalCollection(firebaseMode, 'nursery_children', SEED_CHILDREN));
  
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

  const [revenues, setRevenues] = useState(() => loadLocalCollection(firebaseMode, 'nursery_revenues', SEED_REVENUES));

  const [expenses, setExpenses] = useState(() => loadLocalCollection(firebaseMode, 'nursery_expenses', SEED_EXPENSES));
  const [newExpenseTitle, setNewExpenseTitle] = useState('');
  const [newExpenseAmount, setNewExpenseAmount] = useState('');
  const [newExpenseCategory, setNewExpenseCategory] = useState('أجور ورواتب');

  const [classrooms, setClassrooms] = useState(() => loadLocalCollection(firebaseMode, 'nursery_classrooms', SEED_CLASSROOMS));
  const [newClassroomName, setNewClassroomName] = useState('');
  const [newClassroomSupervisor, setNewClassroomSupervisor] = useState('');
  const [newClassroomAge, setNewClassroomAge] = useState('');

  const [videos, setVideos] = useState(() => loadLocalCollection(firebaseMode, 'nursery_videos', SEED_VIDEOS));
  const [newVideoTitle, setNewVideoTitle] = useState('');
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [newVideoCategory, setNewVideoCategory] = useState('تعليمي');

  const [activities, setActivities] = useState(() => loadLocalCollection(firebaseMode, 'nursery_activities', SEED_ACTIVITIES));
  const [newActivityTitle, setNewActivityTitle] = useState('');
  const [newActivityCategory, setNewActivityCategory] = useState('إنجاز');
  const [newActivityTime, setNewActivityTime] = useState('');

  const [staff, setStaff] = useState(() => loadLocalCollection(firebaseMode, 'nursery_staff', []));

  const [salaryPayments, setSalaryPayments] = useState(() => loadLocalCollection(firebaseMode, 'nursery_salary_payments', []));

  const [dailyReports, setDailyReports] = useState(() => loadLocalCollection(firebaseMode, 'nursery_daily_reports', []));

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

  const { totalPaidRevenue, totalExpenses, totalReceivableBalance, netIncome } = financeTotals(children, revenues, expenses);
  const { presentCount, absentCount, attendancePercentage } = attendanceSummary(children);
  const { overdueChildren, overdueTotal } = overdueFees(children);
  const monthlyAttendanceRows = monthlyAttendance(children, attendanceLogs, reportClassroom, reportMonth);
  const attendanceIndicatorsData = attendanceIndicators(monthlyAttendanceRows, attendanceLogs, children, reportClassroom, reportMonth);
  const attendanceGridData = monthlyAttendanceGrid(children, attendanceLogs, reportClassroom, reportMonth);
  const { filteredLogs, filteredTotalRevenue, filteredTotalExpenses, filteredNetIncome } = filterReportData({ attendanceLogs, revenues, expenses, children, reportFromDate, reportToDate, reportChildId, reportClassroom });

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
    const cleanPhone = cleanEgyptPhone(child.phone);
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
    const cleanPhone = cleanEgyptPhone(child.phone);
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
        @media print {
          @page { size: A4 landscape; margin: 10mm; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; background: white !important; }
          header, aside, nav { display: none !important; }
          main { width: 100% !important; margin: 0 !important; padding: 0 !important; }
          table { page-break-inside: auto; }
          tr { page-break-inside: avoid; }
        }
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
            <DashboardTab
              isDarkMode={isDarkMode}
              isMounted={isMounted}
              currentUser={currentUser}
              hasPermission={hasPermission}
              handleExportData={handleExportData}
              handleImportData={handleImportData}
              children={children}
              classrooms={classrooms}
              presentCount={presentCount}
              totalReceivableBalance={totalReceivableBalance}
              setActiveTab={setActiveTab}
              overdueChildren={overdueChildren}
              overdueTotal={overdueTotal}
              totalPaidRevenue={totalPaidRevenue}
              totalExpenses={totalExpenses}
              netIncome={netIncome}
              revenueHeight={revenueHeight}
              expenseHeight={expenseHeight}
              netHeight={netHeight}
              attendancePercentage={attendancePercentage}
              absentCount={absentCount}
            />
          )}

          {activeTab === 'children' && hasPermission('viewChildren') && (
            <ChildrenTab
              settings={settings}
              isDarkMode={isDarkMode}
              hasPermission={hasPermission}
              searchChildQuery={searchChildQuery}
              setSearchChildQuery={setSearchChildQuery}
              downloadCSV={downloadCSV}
              children={children}
              editingChildId={editingChildId}
              handleSaveChild={handleSaveChild}
              newChildName={newChildName}
              setNewChildName={setNewChildName}
              newChildDob={newChildDob}
              setNewChildDob={setNewChildDob}
              newChildJoinDate={newChildJoinDate}
              setNewChildJoinDate={setNewChildJoinDate}
              newChildPhone={newChildPhone}
              setNewChildPhone={setNewChildPhone}
              newChildMonthlyFee={newChildMonthlyFee}
              setNewChildMonthlyFee={setNewChildMonthlyFee}
              newChildClassroom={newChildClassroom}
              setNewChildClassroom={setNewChildClassroom}
              classrooms={classrooms}
              childSafety={childSafety}
              setChildSafety={setChildSafety}
              newChildAllergies={newChildAllergies}
              setNewChildAllergies={setNewChildAllergies}
              newChildBloodType={newChildBloodType}
              setNewChildBloodType={setNewChildBloodType}
              cancelEditChild={cancelEditChild}
              searchedChildren={searchedChildren}
              calculateTotalDueFee={calculateTotalDueFee}
              expandedChildId={expandedChildId}
              setExpandedChildId={setExpandedChildId}
              startEditChild={startEditChild}
              deleteChild={deleteChild}
            />
          )}

          {activeTab === 'fees' && hasPermission('viewFees') && (
            <FeesTab
              settings={settings}
              isDarkMode={isDarkMode}
              children={children}
              downloadCSV={downloadCSV}
              calculateTotalDueFee={calculateTotalDueFee}
              hasPermission={hasPermission}
              handlePaymentUpdate={handlePaymentUpdate}
              sendWhatsApp={sendWhatsApp}
            />
          )}

          {activeTab === 'accounting' && hasPermission('viewAccounting') && (
            <AccountingTab
              settings={settings}
              isDarkMode={isDarkMode}
              downloadCSV={downloadCSV}
              revenues={revenues}
              expenses={expenses}
              totalPaidRevenue={totalPaidRevenue}
              totalExpenses={totalExpenses}
              netIncome={netIncome}
              deleteRevenue={deleteRevenue}
              hasPermission={hasPermission}
              handleAddExpense={handleAddExpense}
              newExpenseTitle={newExpenseTitle}
              setNewExpenseTitle={setNewExpenseTitle}
              newExpenseAmount={newExpenseAmount}
              setNewExpenseAmount={setNewExpenseAmount}
              newExpenseCategory={newExpenseCategory}
              setNewExpenseCategory={setNewExpenseCategory}
              deleteExpense={deleteExpense}
            />
          )}

          {activeTab === 'attendance' && hasPermission('manageAttendance') && (
            <AttendanceTab
              settings={settings}
              isDarkMode={isDarkMode}
              attendanceSearchQuery={attendanceSearchQuery}
              setAttendanceSearchQuery={setAttendanceSearchQuery}
              attendanceFilterClassroom={attendanceFilterClassroom}
              setAttendanceFilterClassroom={setAttendanceFilterClassroom}
              classrooms={classrooms}
              attendanceDisplayChildren={attendanceDisplayChildren}
              handleStatusChange={handleStatusChange}
            />
          )}

          {activeTab === 'reports' && hasPermission('viewReports') && (
            <ReportsTab
              isDarkMode={isDarkMode}
              settings={settings}
              reportFromDate={reportFromDate}
              setReportFromDate={setReportFromDate}
              reportToDate={reportToDate}
              setReportToDate={setReportToDate}
              reportChildId={reportChildId}
              setReportChildId={setReportChildId}
              reportClassroom={reportClassroom}
              setReportClassroom={setReportClassroom}
              children={children}
              childrenForFilter={childrenForFilter}
              filteredTotalRevenue={filteredTotalRevenue}
              filteredTotalExpenses={filteredTotalExpenses}
              filteredNetIncome={filteredNetIncome}
              filteredLogs={filteredLogs}
              reportMonth={reportMonth}
              setReportMonth={setReportMonth}
              monthlyAttendanceRows={monthlyAttendanceRows}
              attendanceIndicatorsData={attendanceIndicatorsData}
              attendanceGridData={attendanceGridData}
            />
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
            <PermissionsTab
              isDarkMode={isDarkMode}
              editingUserId={editingUserId}
              users={users}
              selectedUserId={selectedUserId}
              setSelectedUserId={setSelectedUserId}
              startEditUser={startEditUser}
              deleteUser={deleteUser}
              userPermissions={userPermissions}
              toggleUserPermission={toggleUserPermission}
              firebaseMode={firebaseMode}
              newName={newName}
              setNewName={setNewName}
              newUsername={newUsername}
              setNewUsername={setNewUsername}
              newPassword={newPassword}
              setNewPassword={setNewPassword}
              newRole={newRole}
              setNewRole={setNewRole}
              handleSaveUser={handleSaveUser}
              cancelEditUser={cancelEditUser}
              handleResetUserPassword={handleResetUserPassword}
            />
          )}

          {activeTab === 'settings' && hasPermission('manageSettings') && (
            <SettingsTab
              isDarkMode={isDarkMode}
              settings={settings}
              updateSettings={updateSettings}
              handleLogoUpload={handleLogoUpload}
            />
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
