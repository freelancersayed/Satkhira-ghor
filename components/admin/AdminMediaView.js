'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import {
  Image as ImageIcon,
  Upload,
  Trash2,
  Copy,
  Check,
  Search,
  RefreshCw,
  Filter,
  ExternalLink,
  Package,
  AlertCircle,
  CheckCircle2,
  FileCheck,
  X,
  Eye,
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
      await fetchMedia();
    } catch (err) {
      if (showNotification) {
        showNotification('মুছতে সমস্যা হয়েছে: ' + err.message, 'error');
      }
    } finally {
      setDeleting(false);
    }
  };

  const formatSize = (bytes) => {
    if (!bytes || bytes === 0) return '০ KB';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const filteredMedia = mediaList.filter((item) => {
    const matchesSearch = item.filename.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (filter === 'used') return item.usedIn && item.usedIn.length > 0;
    if (filter === 'unused') return !item.usedIn || item.usedIn.length === 0;
    return true;
  });

  return (
    <div className="space-y-6 pb-20 sm:pb-8 animate-fadeIn">
      {/* ── Top Bar ── */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-stone-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#016831] to-[#014D24] text-[#FAB116] flex items-center justify-center shadow-xs">
            <ImageIcon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-stone-900 tracking-tight flex items-center gap-2">
              <span>মিডিয়া ও ইমেজ লাইব্রেরি</span>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-300">
                {mediaList.length}টি ফাইল
              </span>
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              আপলোডকৃত সমস্ত ছবির গ্যালারি ব্রাউজ করুন, লিংক কপি করুন এবং অব্যবহৃত ছবি ম্যানেজ করুন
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
            className="p-2.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 transition-all active:scale-95"
            title="রিফ্রেশ করুন"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#016831]' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="px-4 py-2.5 rounded-xl bg-[#016831] hover:bg-[#014D24] text-white text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-2 active:scale-95 disabled:opacity-50"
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

      {/* ── Search & Filter Controls ── */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ফাইলের নাম দিয়ে খুঁজুন..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-stone-200 bg-white text-xs text-stone-900 focus:outline-none focus:border-[#016831]"
          />
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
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
              label: `অব্যবহৃত (${mediaList.filter((m) => !m.usedIn || m.usedIn.length === 0).length})`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl transition-all whitespace-nowrap ${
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

            return (
              <div
                key={item.filename}
                className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden group hover:border-emerald-400 hover:shadow-md transition-all flex flex-col justify-between"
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

                  {/* Usage Badge */}
                  <div className="absolute top-2 left-2">
                    {isUsed ? (
                      <span className="text-[9px] font-bold bg-emerald-600/95 text-white px-1.5 py-0.5 rounded-md shadow-xs flex items-center gap-1 backdrop-blur-xs">
                        <Package className="w-2.5 h-2.5" />
                        <span>{item.usedIn.length} পণ্যে</span>
                      </span>
                    ) : (
                      <span className="text-[9px] font-bold bg-stone-700/80 text-white px-1.5 py-0.5 rounded-md shadow-xs backdrop-blur-xs">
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
                      className="text-[#016831] hover:underline flex items-center gap-0.5"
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

              {/* Products in Use */}
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-stone-700 block">
                  যেসব পণ্যে এই ছবিটি ব্যবহৃত হচ্ছে:
                </span>
                {selectedImage.usedIn && selectedImage.usedIn.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedImage.usedIn.map((p) => (
                      <a
                        key={p.slug}
                        href={`/products/${p.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs bg-emerald-50 text-[#016831] border border-emerald-200 px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 hover:bg-emerald-100"
                      >
                        <span>{p.name}</span>
                        <ExternalLink className="w-3 h-3 text-emerald-600" />
                      </a>
                    ))}
                  </div>
                ) : (
                  <span className="text-xs text-stone-400 bg-stone-100 px-2.5 py-1 rounded-lg inline-block">
                    কোনো সক্রিয় পণ্যে এই ছবিটি যুক্ত নেই (নিরাপদে মুছে ফেলা যাবে)।
                  </span>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-3 border-t border-stone-100 gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(selectedImage.url)}
                  className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold transition-all flex items-center gap-1.5"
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
                  className="px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold transition-all flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>ছবি মুছুন</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Confirmation Modal ── */}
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
                <span className="font-bold text-stone-700">{deleteTarget.filename}</span> ছবিটি স্থায়ীভাবে মুছে ফেলা হবে। এই কাজ পূর্বাবস্থায় ফিরিয়ে আনা যাবে না।
              </p>

              {deleteTarget.usedIn && deleteTarget.usedIn.length > 0 && (
                <div className="mt-3 p-2.5 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900 leading-relaxed text-left">
                  ⚠️ সতর্কতা: এই ছবিটি বর্তমানে <strong>{deleteTarget.usedIn.length}টি পণ্যে</strong> ব্যবহৃত হচ্ছে! ছবিটি মুছে ফেললে পণ্যের পাতা থেকে ছবিটি উধাও হয়ে যাবে।
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-stone-700 text-xs font-bold hover:bg-stone-100"
              >
                বাতিল
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={() => handleDelete(deleteTarget.filename, true)}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md transition-all disabled:opacity-50 flex items-center justify-center gap-1.5"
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
    </div>
  );
}
