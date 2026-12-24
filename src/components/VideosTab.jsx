import React from 'react';

export default function VideosTab({
  isDarkMode,
  videos,
  newVideoTitle,
  setNewVideoTitle,
  newVideoUrl,
  setNewVideoUrl,
  newVideoCategory,
  setNewVideoCategory,
  handleAddVideo,
  deleteVideo,
}) {
  return (
  <div className="space-y-6 print:hidden">
    <div className={`p-4 sm:p-6 rounded-3xl border shadow-sm ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
      <h2 className="text-xl font-bold mb-4">الفيديوهات التعليمية</h2>
      <form onSubmit={handleAddVideo} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <input type="text" value={newVideoTitle} onChange={(e) => setNewVideoTitle(e.target.value)} placeholder="عنوان الفيديو..." className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700' : 'border-slate-300'}`} required />
        <input type="url" value={newVideoUrl} onChange={(e) => setNewVideoUrl(e.target.value)} placeholder="رابط الفيديو..." className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700' : 'border-slate-300'}`} required />
        <select value={newVideoCategory} onChange={(e) => setNewVideoCategory(e.target.value)} className={`px-4 py-2 border rounded-xl text-sm w-full ${isDarkMode ? 'bg-slate-700' : 'border-slate-300'}`}><option value="تعليمي">تعليمي</option><option value="ترفيهي">ترفيهي</option></select>
        <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2 rounded-xl text-sm w-full">إضافة فيديو ➕</button>
      </form>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {videos.map(vid => (
        <div key={vid.id} className={`p-4 sm:p-5 rounded-3xl border shadow-sm flex justify-between items-center ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
          <div><h3 className="font-bold text-sm sm:text-base mb-2">{vid.title}</h3><a href={vid.url} target="_blank" rel="noopener noreferrer" className="text-xs text-indigo-500 font-semibold hover:underline">مشاهدة الفيديو 🎥</a></div>
          <button onClick={() => deleteVideo(vid.id)} className="text-rose-600 hover:bg-rose-50 p-2 rounded-xl">🗑️</button>
        </div>
      ))}
    </div>
  </div>
  );
}
