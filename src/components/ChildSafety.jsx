import React from 'react';

// Child safety profile: health info, emergency contacts, authorized
// pickups, and parent consents. All fields are optional/additive on the
// child record, so children saved before this feature keep working.

export const EMPTY_SAFETY = {
  medications: '',
  chronicConditions: '',
  doctorName: '',
  doctorPhone: '',
  emergencyContacts: [{ name: '', relation: '', phone: '' }],
  authorizedPickups: [{ name: '', relation: '', phone: '' }],
  consents: { photo: false, trips: false, medication: false },
  consentDate: '',
};

const cleanList = (list) => (Array.isArray(list) ? list : [])
  .map((item) => ({
    name: (item?.name || '').trim(),
    relation: (item?.relation || '').trim(),
    phone: (item?.phone || '').trim(),
  }))
  .filter((item) => item.name || item.phone);

// Build the safety form state from a stored child, migrating the legacy
// single `emergencyContact` phone string into the contacts list.
export function safetyFromChild(child = {}) {
  const emergencyContacts = Array.isArray(child.emergencyContacts) && child.emergencyContacts.length
    ? child.emergencyContacts.map((c) => ({ name: c.name || '', relation: c.relation || '', phone: c.phone || '' }))
    : [{ name: '', relation: '', phone: child.emergencyContact && child.emergencyContact !== 'لا يوجد' ? child.emergencyContact : '' }];
  const authorizedPickups = Array.isArray(child.authorizedPickups) && child.authorizedPickups.length
    ? child.authorizedPickups.map((c) => ({ name: c.name || '', relation: c.relation || '', phone: c.phone || '' }))
    : [{ name: '', relation: '', phone: '' }];
  return {
    medications: child.medications || '',
    chronicConditions: child.chronicConditions || '',
    doctorName: child.doctorName || '',
    doctorPhone: child.doctorPhone || '',
    emergencyContacts,
    authorizedPickups,
    consents: {
      photo: child.consents?.photo === true,
      trips: child.consents?.trips === true,
      medication: child.consents?.medication === true,
    },
    consentDate: child.consentDate || '',
  };
}

// Fields to merge into the child record on save. Keeps the legacy
// `emergencyContact` string in sync with the first emergency contact.
export function safetyToChildFields(safety) {
  const emergencyContacts = cleanList(safety.emergencyContacts).slice(0, 2);
  const authorizedPickups = cleanList(safety.authorizedPickups);
  return {
    medications: safety.medications.trim(),
    chronicConditions: safety.chronicConditions.trim(),
    doctorName: safety.doctorName.trim(),
    doctorPhone: safety.doctorPhone.trim(),
    emergencyContacts,
    authorizedPickups,
    consents: { ...safety.consents },
    consentDate: safety.consentDate || '',
    emergencyContact: emergencyContacts[0]?.phone || 'لا يوجد',
  };
}

const hasValue = (value) => Boolean(value && String(value).trim() && String(value).trim() !== 'لا يوجد');

// Teachers must notice allergies/medication at a glance.
export function hasSafetyAlert(child) {
  return hasValue(child?.allergies) || hasValue(child?.medications);
}

export function SafetyAlertBadge({ child }) {
  if (!hasSafetyAlert(child)) return null;
  const parts = [];
  if (hasValue(child.allergies)) parts.push(`حساسية: ${child.allergies}`);
  if (hasValue(child.medications)) parts.push(`دواء: ${child.medications}`);
  return (
    <span className="bg-rose-100 text-rose-800 border border-rose-300 px-2.5 py-1 rounded-full text-[11px] font-extrabold">
      ⚠️ {parts.join(' • ')}
    </span>
  );
}

const CONSENT_LABELS = [
  { key: 'photo', label: 'موافقة على التصوير 📸' },
  { key: 'trips', label: 'موافقة على الرحلات 🚌' },
  { key: 'medication', label: 'موافقة على إعطاء دواء 💊' },
];

function ContactRows({ title, hint, rows, onChange, maxRows, isDarkMode, inputClass }) {
  const updateRow = (index, field, value) => {
    onChange(rows.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
  };
  return (
    <div className="space-y-2">
      <p className="text-sm font-extrabold">{title}</p>
      {hint && <p className="text-xs text-slate-500 -mt-1">{hint}</p>}
      {rows.map((row, index) => (
        <div key={index} className="flex flex-col sm:flex-row gap-2">
          <input type="text" value={row.name} onChange={(e) => updateRow(index, 'name', e.target.value)} placeholder="الاسم..." className={inputClass} />
          <input type="text" value={row.relation} onChange={(e) => updateRow(index, 'relation', e.target.value)} placeholder="صلة القرابة..." className={inputClass} />
          <input type="tel" value={row.phone} onChange={(e) => updateRow(index, 'phone', e.target.value)} placeholder="رقم التليفون..." className={inputClass} />
          {rows.length > 1 && (
            <button type="button" aria-label="حذف" onClick={() => onChange(rows.filter((_, i) => i !== index))}
              className="min-h-[44px] min-w-[44px] rounded-xl bg-rose-50 text-rose-700 font-extrabold shrink-0">🗑️</button>
          )}
        </div>
      ))}
      {rows.length < maxRows && (
        <button type="button" onClick={() => onChange([...rows, { name: '', relation: '', phone: '' }])}
          className={`min-h-[44px] px-4 rounded-xl text-sm font-extrabold ${isDarkMode ? 'bg-slate-700 text-slate-100' : 'bg-indigo-50 text-indigo-800'}`}>
          ➕ إضافة شخص
        </button>
      )}
    </div>
  );
}

// The "الأمان والصحة" section inside the child add/edit form.
export function SafetyFormFields({ safety, setSafety, allergies, setAllergies, bloodType, setBloodType, isDarkMode }) {
  const inputClass = `min-h-[44px] px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`;
  const set = (field, value) => setSafety((prev) => ({ ...prev, [field]: value }));
  const toggleConsent = (key, checked) => {
    setSafety((prev) => ({
      ...prev,
      consents: { ...prev.consents, [key]: checked },
      // Stamp the date the first time any consent is switched on.
      consentDate: checked && !prev.consentDate ? new Date().toISOString().split('T')[0] : prev.consentDate,
    }));
  };

  return (
    <div className={`md:col-span-4 rounded-2xl border-2 border-dashed p-4 space-y-4 ${isDarkMode ? 'border-slate-600' : 'border-rose-200 bg-rose-50/40'}`}>
      <h3 className="font-extrabold">🛡️ الأمان والصحة</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        <select value={bloodType} onChange={(e) => setBloodType(e.target.value)} className={inputClass} aria-label="فصيلة الدم">
          <option value="">فصيلة الدم...</option>
          {['O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-', 'AB-'].map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <input type="text" value={allergies} onChange={(e) => setAllergies(e.target.value)} placeholder="الحساسية (أكل/دواء)..." className={inputClass} />
        <input type="text" value={safety.medications} onChange={(e) => set('medications', e.target.value)} placeholder="أدوية بياخدها..." className={inputClass} />
        <input type="text" value={safety.chronicConditions} onChange={(e) => set('chronicConditions', e.target.value)} placeholder="أمراض مزمنة..." className={inputClass} />
        <input type="text" value={safety.doctorName} onChange={(e) => set('doctorName', e.target.value)} placeholder="اسم الدكتور (اختياري)..." className={inputClass} />
        <input type="tel" value={safety.doctorPhone} onChange={(e) => set('doctorPhone', e.target.value)} placeholder="تليفون الدكتور (اختياري)..." className={inputClass} />
      </div>

      <ContactRows
        title="📞 جهات اتصال الطوارئ (لحد شخصين)"
        rows={safety.emergencyContacts}
        onChange={(rows) => set('emergencyContacts', rows)}
        maxRows={2}
        isDarkMode={isDarkMode}
        inputClass={inputClass}
      />
      <ContactRows
        title="✅ المسموح لهم باستلام الطفل"
        hint="الأشخاص دول بس اللي يقدروا يستلموا الطفل من الحضانة."
        rows={safety.authorizedPickups}
        onChange={(rows) => set('authorizedPickups', rows)}
        maxRows={6}
        isDarkMode={isDarkMode}
        inputClass={inputClass}
      />

      <div>
        <p className="text-sm font-extrabold mb-2">✍️ موافقات ولي الأمر</p>
        <div className="flex flex-wrap gap-2">
          {CONSENT_LABELS.map(({ key, label }) => (
            <label key={key} className={`flex items-center gap-2 min-h-[44px] px-3 rounded-xl border text-sm font-bold cursor-pointer ${safety.consents[key] ? 'bg-emerald-100 border-emerald-300 text-emerald-800' : isDarkMode ? 'border-slate-600 text-slate-300' : 'border-slate-300 text-slate-600'}`}>
              <input type="checkbox" checked={safety.consents[key]} onChange={(e) => toggleConsent(key, e.target.checked)} className="w-5 h-5 accent-emerald-600" />
              {label}
            </label>
          ))}
        </div>
        {safety.consentDate && <p className="text-xs text-slate-500 mt-2">تاريخ الموافقة: {safety.consentDate}</p>}
      </div>
    </div>
  );
}

function DetailRow({ label, value }) {
  if (!hasValue(value)) return null;
  return (
    <p className="text-sm"><span className="font-extrabold">{label}:</span> {value}</p>
  );
}

// Read-only safety summary shown when a child card/row is expanded.
export function SafetyDetails({ child, isDarkMode }) {
  const emergencyContacts = cleanList(child.emergencyContacts);
  const legacyEmergency = emergencyContacts.length === 0 && hasValue(child.emergencyContact)
    ? [{ name: '', relation: '', phone: child.emergencyContact }]
    : emergencyContacts;
  const pickups = cleanList(child.authorizedPickups);
  const consents = CONSENT_LABELS.filter(({ key }) => child.consents?.[key] === true);
  const nothing = !hasValue(child.allergies) && !hasValue(child.medications) && !hasValue(child.chronicConditions)
    && legacyEmergency.length === 0 && pickups.length === 0 && consents.length === 0;

  return (
    <div className={`rounded-2xl border p-4 space-y-2 text-right ${isDarkMode ? 'bg-slate-700/50 border-slate-600' : 'bg-rose-50/60 border-rose-100'}`}>
      <p className="font-extrabold">🛡️ ملف أمان الطفل</p>
      {nothing && <p className="text-sm text-slate-500">لسه ما فيش بيانات أمان مسجلة للطفل ده. عدّل بياناته وضيف الحساسية وجهات الطوارئ والمسموح لهم بالاستلام.</p>}
      <DetailRow label="⚠️ الحساسية" value={child.allergies} />
      <DetailRow label="💊 الأدوية" value={child.medications} />
      <DetailRow label="🩺 أمراض مزمنة" value={child.chronicConditions} />
      <DetailRow label="🩸 فصيلة الدم" value={child.bloodType} />
      <DetailRow label="👨‍⚕️ الدكتور" value={[child.doctorName, child.doctorPhone].filter(hasValue).join(' - ')} />
      {legacyEmergency.length > 0 && (
        <div className="text-sm">
          <p className="font-extrabold">📞 جهات اتصال الطوارئ:</p>
          {legacyEmergency.map((c, i) => (
            <p key={i} className="mr-3">• {[c.name, c.relation].filter(Boolean).join(' - ')}{c.phone ? <> — <span dir="ltr">{c.phone}</span></> : ''}</p>
          ))}
        </div>
      )}
      {pickups.length > 0 && (
        <div className="text-sm">
          <p className="font-extrabold">✅ المسموح لهم بالاستلام:</p>
          {pickups.map((c, i) => (
            <p key={i} className="mr-3">• {[c.name, c.relation].filter(Boolean).join(' - ')}{c.phone ? <> — <span dir="ltr">{c.phone}</span></> : ''}</p>
          ))}
        </div>
      )}
      {consents.length > 0 && (
        <p className="text-sm"><span className="font-extrabold">✍️ الموافقات:</span> {consents.map((c) => c.label).join('، ')}{child.consentDate ? ` (${child.consentDate})` : ''}</p>
      )}
    </div>
  );
}
