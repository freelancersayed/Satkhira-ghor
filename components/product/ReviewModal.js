'use client';

import { useState, useEffect, useRef } from 'react';
import {
  Star,
  X,
  Upload,
  Loader2,
  Sparkles,
  ShieldCheck,
  User,
  MapPin,
  Phone,
  Image as ImageIcon,
} from 'lucide-react';
import ImageUploadInput from '@/components/common/ImageUploadInput';
import { useAuthStore } from '@/store/authStore';

const ratingLabels = {
  1: '১ - অত্যন্ত অসন্তুষ্ট 😞',
  2: '২ - সন্তুষ্ট নই 😐',
  3: '৩ - মোটামুটি ভালো 🙂',
  4: '৪ - খুব ভালো পণ্য 😊',
  5: '৫ - অসাধারণ খাঁটি পণ্য! 🌟',
};

// Compress guest image client-side so review submission stays fast and lightweight
function compressImageToDataUrl(file, maxWidth = 900, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ছবি পড়া সম্ভব হয়নি'));
    reader.onload = (ev) => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('সঠিক ছবি নির্বাচন করুন'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = ev.target?.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function ReviewModal({
  isOpen,
  onClose,
  product = null,
  orderId = '',
  existingReview = null,
  onSuccess,
}) {
  const { user } = useAuthStore();
  const [selectedProduct, setSelectedProduct] = useState(product);
  const [productsList, setProductsList] = useState([]);
  const [userName, setUserName] = useState('');
  const [userPhone, setUserPhone] = useState('');
  const [district, setDistrict] = useState('');
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [compressingImg, setCompressingImg] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const guestFileInputRef = useRef(null);

  useEffect(() => {
    if (product) {
      setSelectedProduct(product);
    } else if (isOpen && productsList.length === 0) {
      fetch('/api/products?limit=50')
        .then((res) => res.json())
        .then((data) => {
          if (data.products && data.products.length > 0) {
            setProductsList(data.products);
            if (!selectedProduct) setSelectedProduct(data.products[0]);
          }
        })
        .catch(() => {});
    }
  }, [product, isOpen, productsList.length, selectedProduct]);

  useEffect(() => {
    if (existingReview) {
      setUserName(existingReview.userName || user?.name || '');
      setUserPhone(existingReview.userPhone || user?.phone || '');
      setDistrict(existingReview.district || '');
      setRating(existingReview.rating || 5);
      setComment(existingReview.comment || '');
      setImageUrl(existingReview.images?.[0] || '');
    } else {
      setUserName(user?.name || '');
      setUserPhone(user?.phone || '');
      setDistrict('');
      setRating(5);
      setComment('');
      setImageUrl('');
    }
    setError('');
  }, [existingReview, isOpen, user]);

  if (!isOpen) return null;

  const handleGuestFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/') && !/\.(jpe?g|png|webp|gif|avif|heic|heif|jfif|bmp)$/i.test(file.name)) {
      setError('দয়া করে একটি সঠিক ছবি (JPG, PNG, WEBP) নির্বাচন করুন');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError('ছবির আকার সর্বোচ্চ ১৫ MB হতে পারবে');
      return;
    }
    try {
      setCompressingImg(true);
      setError('');
      const dataUrl = await compressImageToDataUrl(file);
      setImageUrl(dataUrl);
    } catch (err) {
      setError(err.message || 'ছবি প্রসেস করতে সমস্যা হয়েছে');
    } finally {
      setCompressingImg(false);
      if (guestFileInputRef.current) guestFileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProduct) {
      setError('দয়া করে একটি পণ্য নির্বাচন করুন');
      return;
    }

    if (!userName.trim()) {
      setError('দয়া করে আপনার নাম লিখুন');
      return;
    }

    if (!comment.trim()) {
      setError('দয়া করে আপনার মতামত বা অভিজ্ঞতা লিখুন');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: selectedProduct._id || selectedProduct.id,
          productSlug: selectedProduct.slug,
          productName: selectedProduct.name,
          productImage: selectedProduct.image,
          userName: userName.trim(),
          userPhone: userPhone.trim(),
          district: district.trim(),
          rating,
          comment: comment.trim(),
          images: imageUrl ? [imageUrl] : [],
          orderId,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'রিভিউ সাবমিট ব্যর্থ হয়েছে');
      }

      if (onSuccess) {
        onSuccess(data.review, data.message);
      }
      onClose();
    } catch (err) {
      setError(err.message || 'রিভিউ পাঠাতে সমস্যা হয়েছে');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl p-5 sm:p-7 max-w-lg w-full border border-[#E8E2D5] shadow-2xl my-auto max-h-[92vh] overflow-y-auto space-y-4 animate-scaleUp"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#E8E2D5]">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-[#FEF3C7] text-[#D97706] flex items-center justify-center shrink-0">
              <Star className="w-5 h-5 fill-current" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#016831]">
                {existingReview ? 'রিভিউ সম্পাদনা করুন' : 'পণ্য সম্পর্কে রিভিউ দিন'}
              </h3>
              <p className="text-[11px] text-slate-500">
                লগইন ছাড়াই সরাসরি আপনার অভিজ্ঞতা ও মতামত জানান
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="min-w-[40px] min-h-[40px] p-1.5 rounded-full hover:bg-gray-100 text-slate-500 transition-colors flex items-center justify-center"
            aria-label="বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Product selector or info */}
        {product ? (
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#FDFBF7] border border-[#E8E2D5]">
            <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-[#FEF3C7] flex-shrink-0">
              {product.image ? (
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-base">🍯</div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-[#016831] truncate">{product.name}</p>
              <div className="flex items-center gap-1.5 text-[10px] text-emerald-800 font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>সাতক্ষীরা ঘর কাস্টমার রিভিউ</span>
              </div>
            </div>
          </div>
        ) : productsList.length > 0 ? (
          <div>
            <label className="block text-xs font-bold text-[#016831] mb-1">
              কোন পণ্যের রিভিউ দিতে চান? <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedProduct?._id || selectedProduct?.id || ''}
              onChange={(e) => {
                const found = productsList.find((p) => (p._id || p.id) === e.target.value);
                setSelectedProduct(found);
              }}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#E8E2D5] bg-[#FDFBF7] text-xs font-bold text-slate-900 outline-none focus:border-[#016831]"
            >
              {productsList.map((p) => (
                <option key={p._id || p.id} value={p._id || p.id}>
                  {p.name} ({p.categoryName || p.category})
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Reviewer Name & District */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#016831] mb-1 flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-[#D97706]" />
                <span>আপনার নাম <span className="text-red-500">*</span></span>
              </label>
              <input
                type="text"
                required
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="যেমন: মো. করিম উল্লাহ"
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E8E2D5] bg-[#FDFBF7] text-xs text-slate-900 focus:outline-none focus:border-[#016831]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#016831] mb-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#D97706]" />
                <span>জেলা / এলাকা (ঐচ্ছিক)</span>
              </label>
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="যেমন: ঢাকা / সাতক্ষীরা"
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E8E2D5] bg-[#FDFBF7] text-xs text-slate-900 focus:outline-none focus:border-[#016831]"
              />
            </div>
          </div>

          {/* Optional Phone for Verified Purchase Badge */}
          <div>
            <label className="block text-xs font-bold text-[#016831] mb-1 flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-[#D97706]" />
              <span>মোবাইল নম্বর (ঐচ্ছিক — যাচাইকৃত ক্রেতা ব্যাজের জন্য)</span>
            </label>
            <input
              type="tel"
              value={userPhone}
              onChange={(e) => setUserPhone(e.target.value)}
              placeholder="01XXXXXXXXX (নম্বরটি ওয়েবসাইটে গোপন থাকবে)"
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E8E2D5] bg-[#FDFBF7] text-xs text-slate-900 focus:outline-none focus:border-[#016831]"
            />
          </div>

          {/* Star Rating Selection */}
          <div className="text-center py-2 bg-[#FDFBF7] rounded-2xl border border-[#E8E2D5] space-y-2">
            <span className="text-xs font-bold text-[#016831] block">
              আপনার রেটিং নির্বাচন করুন:
            </span>
            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => {
                const currentRating = hoverRating || rating;
                const isFilled = star <= currentRating;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="min-w-[44px] min-h-[44px] p-1 flex items-center justify-center transition-transform hover:scale-125 focus:outline-none"
                  >
                    <Star
                      className={`w-8 h-8 transition-colors ${
                        isFilled
                          ? 'text-[#F59E0B] fill-[#F59E0B]'
                          : 'text-gray-300 hover:text-[#F59E0B]/50'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            <p className="text-xs font-bold text-amber-700">
              {ratingLabels[hoverRating || rating]}
            </p>
          </div>

          {/* Comment Box */}
          <div>
            <label className="block text-xs font-bold text-[#016831] mb-1">
              আপনার মতামত ও পর্যালোচনা <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="পণ্যটি আপনার কেমন লেগেছে? খাঁটি স্বাদ, ঘ্রাণ, প্যাকেজিং ও ডেলিভারি সম্পর্কে লিখুন..."
              className="w-full px-3 py-2.5 rounded-2xl border border-[#E8E2D5] bg-[#FDFBF7] text-xs text-slate-900 focus:outline-none focus:border-[#016831] resize-none"
            />
          </div>

          {/* Photo upload: full ImageUploadInput when logged in, compressed client upload for guests */}
          {user ? (
            <ImageUploadInput
              value={imageUrl}
              onChange={(url) => setImageUrl(url)}
              label="পণ্যের ছবি যুক্ত করুন (ঐচ্ছিক)"
              helpText="ফোনের গ্যালারি বা ফোল্ডার থেকে ডেলিভারি পাওয়া পণ্যের ছবি আপলোড করতে পারেন"
              allowUrlPaste={false}
            />
          ) : (
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#016831]">
                পণ্যের ছবি যুক্ত করুন (ঐচ্ছিক)
              </label>
              <input
                ref={guestFileInputRef}
                type="file"
                accept="image/*, .jpg, .jpeg, .png, .webp"
                className="hidden"
                onChange={handleGuestFileSelect}
              />
              {imageUrl ? (
                <div className="flex items-center gap-3 p-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/50">
                  <img
                    src={imageUrl}
                    alt="Preview"
                    className="w-14 h-14 rounded-xl object-cover border border-[#E8E2D5]"
                  />
                  <div className="flex-1 text-xs text-[#016831] font-bold">
                    ছবি সংযুক্ত হয়েছে ✓
                  </div>
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="min-w-[36px] min-h-[36px] p-1.5 rounded-lg bg-white text-red-600 border border-red-200 hover:bg-red-50 flex items-center justify-center"
                    title="ছবি সরান"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={compressingImg}
                  onClick={() => guestFileInputRef.current?.click()}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl border border-dashed border-[#016831]/40 bg-[#FDFBF7] hover:bg-emerald-50/60 text-xs font-bold text-[#016831] flex items-center justify-center gap-2 transition-colors"
                >
                  {compressingImg ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>ছবি প্রস্তুত হচ্ছে...</span>
                    </>
                  ) : (
                    <>
                      <ImageIcon className="w-4 h-4 text-[#D97706]" />
                      <span>গ্যালারি থেকে ছবি দিন (ঐচ্ছিক)</span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
              {error}
            </div>
          )}

          {/* Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E8E2D5]">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E8E2D5] text-xs font-bold text-slate-600 hover:bg-gray-100 transition-colors"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={submitting || compressingImg}
              className="min-h-[44px] flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 rounded-xl text-xs font-black transition-all shadow-md hover:scale-[1.02] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                  <span>জমা দেওয়া হচ্ছে...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-slate-950" />
                  <span>{existingReview ? 'রিভিউ আপডেট করুন' : 'রিভিউ প্রকাশ করুন'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
