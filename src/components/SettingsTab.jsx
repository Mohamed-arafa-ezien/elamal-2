import React from 'react';

export default function SettingsTab({
  isDarkMode, settings, updateSettings, handleLogoUpload,
}) {
  return (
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
  );
}
