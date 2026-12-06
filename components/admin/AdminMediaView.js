'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import {
  Image as ImageIcon,
  Upload,
  Trash2,
  Copy,
  Check,
  Search,
  RefreshCw,
  ExternalLink,
  Package,
  AlertCircle,
  X,
  CheckSquare,
  Square,
  HardDrive,
} from 'lucide-react';

export default function AdminMediaView({ showNotification }) {
  const [mediaList, setMediaList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'used' | 'unused'
  const [copiedUrl, setCopiedUrl] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);
  const [selectedFilenames, setSelectedFilenames] = useState([]);
  const [deleting, setDeleting] = useState(false);
  const fileInputRef = useRef(null);

  const fetchMedia = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/media');
      const data = await res.json();
      if (res.ok && data.success) {
        setMediaList(data.media || []);
      }
    } catch (err) {
      console.error('Fetch media error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedia();
  }, []);

  const formatSize = (bytes) => {
    if (!bytes || bytes === 0) return '০ KB';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const unusedMedia = useMemo(
    () => mediaList.filter((m) => !m.usedIn || m.usedIn.length === 0),
    [mediaList]
  );

  const totalBytes = useMemo(
    () => mediaList.reduce((sum, m) => sum + (m.size || 0), 0),
    [mediaList]
  );

  const unusedBytes = useMemo(
    () => unusedMedia.reduce((sum, m) => sum + (m.size || 0), 0),
    [unusedMedia]
  );

  const selectedBytes = useMemo(() => {
    const selectedSet = new Set(selectedFilenames);
    return mediaList
      .filter((m) => selectedSet.has(m.filename))
      .reduce((sum, m) => sum + (m.size || 0), 0);
  }, [mediaList, selectedFilenames]);

  const filteredMedia = useMemo(() => {
    return mediaList.filter((item) => {
      const matchesSearch = item.filename.toLowerCase().includes(search.toLowerCase());
      if (!matchesSearch) return false;
      if (filter === 'used') return item.usedIn && item.usedIn.length > 0;
      if (filter === 'unused') return !item.usedIn || item.usedIn.length === 0;
      return true;
    });
  }, [mediaList, search, filter]);

  const toggleSelect = (filename) => {
    setSelectedFilenames((prev) =>
      prev.includes(filename) ? prev.filter((f) => f !== filename) : [...prev, filename]
    );
  };

  const handleSelectAllUnused = () => {
    if (unusedMedia.length === 0) {
      if (showNotification) showNotification('কোনো অব্যবহৃত ছবি নেই!', 'success');
      return;
    }
    setFilter('unused');
    setSelectedFilenames(unusedMedia.map((m) => m.filename));
  };

  const handleSelectAllVisible = () => {
    const visibleNames = filteredMedia.map((m) => m.filename);
    const allSelected = visibleNames.length > 0 && visibleNames.every((f) => selectedFilenames.includes(f));
    if (allSelected) {
      setSelectedFilenames((prev) => prev.filter((f) => !visibleNames.includes(f)));
    } else {
      setSelectedFilenames((prev) => Array.from(new Set([...prev, ...visibleNames])));
    }
  };

  const handleCopy = (url) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      setTimeout(() => setCopiedUrl(''), 2000);
      if (showNotification) {
        showNotification('ছবির লিংক কপি করা হয়েছে!', 'success');
      }
    }
  };

  const handleFileUpload = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    try {
      setUploading(true);
      let successCount = 0;

      for (let i = 0; i < files.length; i++) {
        const formData = new FormData();
        formData.append('file', files[i]);

        const res = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });
        const data = await res.json();
        if (res.ok && data.success) {
          successCount++;
        }
      }

      if (showNotification) {
        showNotification(`${successCount}টি ছবি সফলভাবে আপলোড হয়েছে!`, 'success');
      }
      await fetchMedia();
    } catch (err) {
      if (showNotification) {
        showNotification('ছবি আপলোড ব্যর্থ হয়েছে: ' + err.message, 'error');
      }
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (filename, force = false) => {
    try {
      setDeleting(true);
      const res = await fetch(`/api/media?filename=${encodeURIComponent(filename)}${force ? '&force=true' : ''}`, {
        method: 'DELETE',
      });
      const data = await res.json();

      if (!res.ok) {
        if (showNotification) {
          showNotification(data.message || 'ছবি মোছা সম্ভব হয়নি', 'error');
        }
        return;
      }

      if (showNotification) {
        showNotification('ছবি সফলভাবে মুছে ফেলা হয়েছে!', 'success');
      }
      setDeleteTarget(null);
      setSelectedImage(null);
      setSelectedFilenames((prev) => prev.filter((f) => f !== filename));
      await fetchMedia();
    } catch (err) {
      if (showNotification) {
        showNotification('মুছতে সমস্যা হয়েছে: ' + err.message, 'error');
      }
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedFilenames.length === 0) return;
    try {
      setDeleting(true);
      const res = await fetch('/api/media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filenames: selectedFilenames, force: false }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (showNotification) {
          showNotification(data.message || 'ছবিগুলো মোছা সম্ভব হয়নি', 'error');
        }
        return;
      }

      const freedLabel = data.freedBytes ? ` (${formatSize(data.freedBytes)} খালি হয়েছে)` : '';
      const skippedNote =
        data.skippedInUseCount > 0 ? ` — ব্যবহৃত ${data.skippedInUseCount}টি নিরাপদ রাখা হয়েছে` : '';

      if (showNotification) {
        showNotification(`${data.message}${freedLabel}${skippedNote}`, 'success');
      }
      setBulkDeleteConfirm(false);
      setSelectedFilenames([]);
      await fetchMedia();
    } catch (err) {
      if (showNotification) {
        showNotification('বাল্ক ডিলিট ব্যর্থ হয়েছে: ' + err.message, 'error');
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5 pb-24 sm:pb-8 animate-fadeIn">
      {/* ── Top Bar ── */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-stone-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#016831] to-[#014D24] text-[#FAB116] flex items-center justify-center shadow-xs shrink-0">
            <ImageIcon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-stone-900 tracking-tight flex flex-wrap items-center gap-2">
              <span>মিডিয়া ও ইমেজ লাইব্রেরি</span>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-300">
                {mediaList.length}টি ফাইল • {formatSize(totalBytes)}
              </span>
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              আপলোডকৃত সমস্ত ছবির গ্যালারি ব্রাউজ করুন, এবং অব্যবহৃত ছবি একসাথে ডিলিট করে ডাটাবেস স্টোরেজ সাশ্রয় করুন
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            multiple
            accept="image/*"
            className="hidden"
          />

          <button
            type="button"
            onClick={fetchMedia}
            disabled={loading}
            className="min-w-[44px] min-h-[44px] p-2.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 transition-all active:scale-95 flex items-center justify-center"
            title="রিফ্রেশ করুন"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#016831]' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#016831] hover:bg-[#014D24] text-white text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-2 active:scale-95 disabled:opacity-50"
          >
            {uploading ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Upload className="w-4 h-4 text-[#FAB116]" />
            )}
            <span>{uploading ? 'আপলোড হচ্ছে...' : 'নতুন ছবি আপলোড'}</span>
          </button>
        </div>
      </div>

      {/* ── Storage Cleanup & One-Click Unused Selection Banner ── */}
      {!loading && unusedMedia.length > 0 && (
        <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <HardDrive className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-extrabold text-amber-950">
                ডাটাবেস স্টোরেজ ক্লিনআপ: {unusedMedia.length}টি অব্যবহৃত ছবি ({formatSize(unusedBytes)})
              </p>
              <p className="text-[11px] text-amber-800/90">
                এগুলো কোনো পণ্য, ব্যানার, ক্যাটাগরি, লোগো বা অর্ডারে ব্যবহৃত হচ্ছে না। চাইলে এক ক্লিকে সিলেক্ট করে মুছে ফেলতে পারেন।
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSelectAllUnused}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <CheckSquare className="w-4 h-4" />
              <span>সব অব্যবহৃত সিলেক্ট করুন ({unusedMedia.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* ── Search, Filter & Bulk Selection Controls ── */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-md">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ফাইলের নাম দিয়ে খুঁজুন..."
              className="w-full min-h-[40px] pl-9 pr-4 py-2 rounded-xl border border-stone-200 bg-white text-xs text-stone-900 focus:outline-none focus:border-[#016831]"
            />
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          </div>

          {filteredMedia.length > 0 && (
            <button
              type="button"
              onClick={handleSelectAllVisible}
              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              {filteredMedia.every((m) => selectedFilenames.includes(m.filename)) ? (
                <CheckSquare className="w-4 h-4 text-[#016831]" />
              ) : (
                <Square className="w-4 h-4 text-stone-400" />
              )}
              <span>দৃশ্যমান সব সিলেক্ট</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-bold scrollbar-none">
          {[
            { id: 'all', label: `সকল ছবি (${mediaList.length})` },
            {
              id: 'used',
              label: `ব্যবহৃত (${mediaList.filter((m) => m.usedIn?.length > 0).length})`,
            },
            {
              id: 'unused',
              label: `অব্যবহৃত (${unusedMedia.length})`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[40px] px-3 py-1.5 rounded-xl transition-all whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[#016831] text-white shadow-xs'
                  : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Bulk Action Bar when files are selected ── */}
      {selectedFilenames.length > 0 && (
        <div className="bg-slate-900 text-white rounded-2xl p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg sticky top-2 z-30">
          <div className="flex items-center gap-2.5">
            <span className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black text-xs">
              {selectedFilenames.length}টি নির্বাচিত
            </span>
            <span className="text-xs text-slate-300">
              মোট সাইজ: <strong className="text-white">{formatSize(selectedBytes)}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedFilenames([])}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors"
            >
              সিলেকশন বাতিল
            </button>

            <button
              type="button"
              onClick={() => setBulkDeleteConfirm(true)}
              className="min-h-[40px] px-4 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition-all"
            >
              <Trash2 className="w-4 h-4" />
              <span>অব্যবহৃতগুলো ডিলিট করুন</span>
            </button>
          </div>
        </div>
      )}

      {/* ── Images Grid ── */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {[...Array(12)].map((_, i) => (
            <div
              key={i}
              className="bg-stone-100 rounded-2xl h-44 animate-pulse border border-stone-200"
            />
          ))}
        </div>
      ) : filteredMedia.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-stone-200 shadow-xs space-y-3">
          <ImageIcon className="w-12 h-12 text-stone-300 mx-auto" />
          <h3 className="text-sm font-bold text-stone-700">কোনো মিডিয়া ফাইল পাওয়া যায়নি</h3>
          <p className="text-xs text-stone-400">
            {search ? 'অন্য নাম দিয়ে সার্চ করুন' : 'নতুন ছবি আপলোড করতে উপরের বাটনে চাপ দিন'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
          {filteredMedia.map((item) => {
            const isUsed = item.usedIn && item.usedIn.length > 0;
            const isCopied = copiedUrl === item.url;
            const isSelected = selectedFilenames.includes(item.filename);

            return (
              <div
                key={item.filename}
                className={`bg-white rounded-2xl border shadow-2xs overflow-hidden group transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'border-[#016831] ring-2 ring-[#016831]/40 shadow-md'
                    : 'border-stone-200 hover:border-emerald-400 hover:shadow-md'
                }`}
              >
                {/* Thumbnail Container */}
                <div
                  className="relative aspect-square bg-stone-50 overflow-hidden cursor-pointer"
                  onClick={() => setSelectedImage(item)}
                >
                  <img
                    src={item.url}
                    alt={item.filename}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />

                  {/* Selection Checkbox */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSelect(item.filename);
                    }}
                    aria-label={`সিলেক্ট ${item.filename}`}
                    className={`absolute top-2 right-2 z-20 w-7 h-7 rounded-lg flex items-center justify-center transition-all shadow-sm ${
                      isSelected
                        ? 'bg-[#016831] text-white'
                        : 'bg-white/90 text-stone-600 hover:bg-white'
                    }`}
                  >
                    {isSelected ? <Check className="w-4 h-4 stroke-[3]" /> : <Square className="w-4 h-4" />}
                  </button>

                  {/* Usage Badge */}
                  <div className="absolute top-2 left-2 z-10">
                    {isUsed ? (
                      <span
                        className="text-[9px] font-bold bg-emerald-600/95 text-white px-1.5 py-0.5 rounded-md shadow-xs flex items-center gap-1 backdrop-blur-xs max-w-[100px] truncate"
                        title={item.usedIn.map((u) => u.name).join(', ')}
                      >
                        <Package className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate">ব্যবহৃত ({item.usedIn.length})</span>
                      </span>
                    ) : (
                      <span className="text-[9px] font-bold bg-stone-700/85 text-white px-1.5 py-0.5 rounded-md shadow-xs backdrop-blur-xs">
                        অব্যবহৃত
                      </span>
                    )}
                  </div>

                  {/* Hover Overlay Actions */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopy(item.url);
                      }}
                      className="p-2 rounded-xl bg-white/90 text-stone-800 hover:bg-white shadow-xs transition-all active:scale-95"
                      title="লিংক কপি করুন"
                    >
                      {isCopied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTarget(item);
                      }}
                      className="p-2 rounded-xl bg-red-600 text-white hover:bg-red-700 shadow-xs transition-all active:scale-95"
                      title="ছবি মুছুন"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Info Bar */}
                <div className="p-2.5 space-y-1 bg-white">
                  <p
                    className="text-[11px] font-bold text-stone-800 truncate"
                    title={item.filename}
                  >
                    {item.filename}
                  </p>
                  <div className="flex items-center justify-between text-[10px] text-stone-400 font-mono">
                    <span>{formatSize(item.size)}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(item.url)}
                      className="text-[#016831] hover:underline flex items-center gap-0.5 font-sans font-bold"
                    >
                      {isCopied ? 'কপি হয়েছে' : 'লিংক নিন'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Image Details / Preview Modal ── */}
      {selectedImage && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn"
          onClick={() => setSelectedImage(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-stone-200 animate-scaleUp"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-video bg-stone-900 flex items-center justify-center overflow-hidden">
              <img
                src={selectedImage.url}
                alt={selectedImage.filename}
                className="max-h-full max-w-full object-contain"
              />
              <button
                type="button"
                onClick={() => setSelectedImage(null)}
                className="absolute top-3 right-3 p-1.5 rounded-full bg-black/60 text-white hover:bg-black transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-stone-900 break-all">
                  {selectedImage.filename}
                </h3>
                <p className="text-xs text-stone-500 font-mono mt-0.5">
                  সাইজ: {formatSize(selectedImage.size)} • লিংক: {selectedImage.url}
                </p>
              </div>

              {/* Where Image Is Used */}
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-stone-700 block">
                  ওয়েবসাইটের যেখানে ছবিটি ব্যবহৃত হচ্ছে:
                </span>
                {selectedImage.usedIn && selectedImage.usedIn.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedImage.usedIn.map((u) =>
                      u.type === 'product' ? (
                        <a
                          key={u.slug}
                          href={`/products/${u.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs bg-emerald-50 text-[#016831] border border-emerald-200 px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 hover:bg-emerald-100"
                        >
                          <span>{u.name}</span>
                          <ExternalLink className="w-3 h-3 text-emerald-600" />
                        </a>
                      ) : (
                        <span
                          key={u.slug}
                          className="text-xs bg-emerald-50 text-[#016831] border border-emerald-200 px-2.5 py-1 rounded-lg font-bold flex items-center gap-1"
                        >
                          <span>{u.name}</span>
                        </span>
                      )
                    )}
                  </div>
                ) : (
                  <span className="text-xs text-stone-500 bg-stone-100 px-2.5 py-1 rounded-lg inline-block">
                    কোনো পণ্য, ব্যানার, ক্যাটাগরি বা অর্ডারে যুক্ত নেই (নিরাপদে মুছে ফেলা যাবে)।
                  </span>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-3 border-t border-stone-100 gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(selectedImage.url)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold transition-all flex items-center gap-1.5"
                >
                  {copiedUrl === selectedImage.url ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-stone-600" />
                  )}
                  <span>{copiedUrl === selectedImage.url ? 'কপি হয়েছে' : 'লিংক কপি করুন'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDeleteTarget(selectedImage)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold transition-all flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>ছবি মুছুন</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Single Delete Confirmation Modal ── */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl border border-stone-200 text-center animate-scaleUp"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-base font-black text-stone-900">আপনি কি নিশ্চিত?</h3>
              <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                <span className="font-bold text-stone-700 break-all">{deleteTarget.filename}</span> ছবিটি স্থায়ীভাবে মুছে ফেলা হবে। এই কাজ পূর্বাবস্থায় ফিরিয়ে আনা যাবে না।
              </p>

              {deleteTarget.usedIn && deleteTarget.usedIn.length > 0 && (
                <div className="mt-3 p-2.5 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900 leading-relaxed text-left">
                  ⚠️ সতর্কতা: এই ছবিটি বর্তমানে <strong>{deleteTarget.usedIn.length}টি জায়গায়</strong> ব্যবহৃত হচ্ছে! ছবিটি মুছে ফেললে সাইট থেকে ছবিটি উধাও হয়ে যাবে।
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 min-h-[44px] py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-stone-700 text-xs font-bold hover:bg-stone-100"
              >
                বাতিল
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={() => handleDelete(deleteTarget.filename, true)}
                className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md transition-all disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {deleting ? (
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>হ্যাঁ, মুছে ফেলুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Bulk Delete Confirmation Modal ── */}
      {bulkDeleteConfirm && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn"
          onClick={() => !deleting && setBulkDeleteConfirm(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl border border-stone-200 text-center animate-scaleUp"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-base font-black text-stone-900">
                নির্বাচিত ছবিগুলো মুছে ফেলবেন?
              </h3>
              <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">
                মোট <strong>{selectedFilenames.length}টি</strong> ছবি ({formatSize(selectedBytes)}) ডাটাবেস ও সার্ভার থেকে স্থায়ীভাবে মুছে ফেলা হবে।
              </p>
              <div className="mt-3 p-2.5 bg-emerald-50 rounded-xl border border-emerald-200 text-[11px] text-emerald-900 leading-relaxed text-left">
                🛡️ নিরাপত্তা: নির্বাচিতগুলোর মধ্যে কোনো ছবি যদি সক্রিয় পণ্য, ব্যানার, ক্যাটাগরি, লোগো বা অর্ডারে ব্যবহৃত থাকে, তবে সেটি স্বয়ংক্রিয়ভাবে সুরক্ষিত রাখা হবে।
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setBulkDeleteConfirm(false)}
                className="flex-1 min-h-[44px] py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-stone-700 text-xs font-bold hover:bg-stone-100"
              >
                বাতিল
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={handleBulkDelete}
                className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md transition-all disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {deleting ? (
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>হ্যাঁ, ডিলিট করুন</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
