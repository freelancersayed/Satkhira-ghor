'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  BellRing,
  BellOff,
  Download,
  Smartphone,
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
} from 'lucide-react';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function getDeviceLabel() {
  if (typeof navigator === 'undefined') return 'Admin Device';
  const ua = navigator.userAgent || '';
  if (/Android/i.test(ua)) return 'Android Phone';
  if (/iPhone/i.test(ua)) return 'iPhone App';
  if (/iPad/i.test(ua)) return 'iPad App';
  if (/Windows/i.test(ua)) return 'Windows PC';
  if (/Mac/i.test(ua)) return 'Mac';
  return 'Web Browser';
}

export default function AdminPushAlertControls({ onNotify }) {
  const [supported, setSupported] = useState(true);
  const [permission, setPermission] = useState('default');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [totalSubscribers, setTotalSubscribers] = useState(0);
  const [publicKey, setPublicKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [testLoading, setTestLoading] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const notify = useCallback(
    (msg, type = 'success') => {
      if (typeof onNotify === 'function') {
        onNotify(msg, type);
      }
    },
    [onNotify]
  );

  const syncPushStatus = useCallback(async () => {
    if (typeof window === 'undefined') return;

    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
    setIsStandalone(standalone);
    setIsIOS(/iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream);

    const hasPush =
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window;
    setSupported(hasPush);

    if (!hasPush) {
      setLoading(false);
      return;
    }

    setPermission(Notification.permission);

    try {
      const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      const existingSub = await reg.pushManager.getSubscription();
      const endpointParam = existingSub?.endpoint
        ? `?endpoint=${encodeURIComponent(existingSub.endpoint)}`
        : '';

      const res = await fetch(`/api/admin/push${endpointParam}`, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setPublicKey(data.publicKey || '');
        setIsSubscribed(Boolean(existingSub && data.subscribed));
        setTotalSubscribers(Number(data.totalSubscribers || 0));
      }
    } catch (err) {
      console.error('Push init error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    syncPushStatus();

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      notify('সাতক্ষীরা ঘর অ্যাপ আপনার ফোনে ইনস্টল হয়েছে!', 'success');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [syncPushStatus, notify]);

  const handleInstallApp = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
      return;
    }
    setShowGuide((prev) => !prev);
  };

  const handleEnablePush = async () => {
    if (!supported) {
      if (isIOS && !isStandalone) {
        setShowGuide(true);
        notify('iPhone-এ অ্যালার্ট পেতে প্রথমে হোম স্ক্রিনে Add করুন', 'error');
      } else {
        notify('এই ব্রাউজার পুশ নোটিফিকেশন সাপোর্ট করে না', 'error');
      }
      return;
    }

    setActionLoading(true);
    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);

      if (perm !== 'granted') {
        notify(
          'ব্রাউজার থেকে নোটিফিকেশন পারমিশন ব্লক করা আছে। সেটিংস থেকে Allow করুন।',
          'error'
        );
        return;
      }

      let activeKey = publicKey;
      if (!activeKey) {
        const res = await fetch('/api/admin/push', { credentials: 'include' });
        const data = await res.json();
        activeKey = data.publicKey;
        setPublicKey(activeKey);
      }

      if (!activeKey) {
        notify('VAPID কী পাওয়া যায়নি', 'error');
        return;
      }

      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(activeKey),
        });
      }

      const saveRes = await fetch('/api/admin/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          subscription: sub.toJSON(),
          deviceLabel: getDeviceLabel(),
        }),
      });

      const saveData = await saveRes.json();
      if (!saveRes.ok) {
        notify(saveData.message || 'পুশ চালু করতে সমস্যা হয়েছে', 'error');
        return;
      }

      setIsSubscribed(true);
      setTotalSubscribers(Number(saveData.totalSubscribers || 1));
      notify(saveData.message || 'অর্ডার পুশ অ্যালার্ট চালু হয়েছে!', 'success');

      // Send a welcoming test push automatically so user immediately sees it
      await fetch('/api/admin/push', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ endpoint: sub.endpoint }),
      }).catch(() => {});
    } catch (err) {
      console.error('Enable push failed:', err);
      notify('পুশ নোটিফিকেশন চালু করা যায়নি: ' + err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDisablePush = async () => {
    setActionLoading(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await fetch('/api/admin/push', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ endpoint: sub.endpoint }),
        });
        await sub.unsubscribe();
      }
      setIsSubscribed(false);
      setTotalSubscribers((prev) => Math.max(0, prev - 1));
      notify('এই ডিভাইস থেকে পুশ অ্যালার্ট বন্ধ করা হয়েছে', 'success');
    } catch (err) {
      notify('বন্ধ করতে সমস্যা হয়েছে', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSendTestPush = async () => {
    setTestLoading(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      const res = await fetch('/api/admin/push', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ endpoint: sub?.endpoint || '' }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        notify(data.message || 'টেস্ট নোটিফিকেশন পাঠানো হয়েছে!', 'success');
      } else {
        notify(data.message || 'টেস্ট পাঠানো যায়নি', 'error');
      }
    } catch {
      notify('টেস্ট নোটিফিকেশন পাঠাতে সমস্যা হয়েছে', 'error');
    } finally {
      setTestLoading(false);
    }
  };

  if (loading || bannerDismissed) return null;

  return (
    <div className="bg-emerald-50 border-b border-emerald-200 px-3 sm:px-6 py-2.5">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        {/* Left status summary */}
        <div className="flex items-start sm:items-center gap-2.5">
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
              isSubscribed
                ? 'bg-emerald-600 text-white'
                : 'bg-amber-100 text-amber-700'
            }`}
          >
            {isSubscribed ? (
              <BellRing className="w-4 h-4" />
            ) : (
              <Smartphone className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-900 flex flex-wrap items-center gap-1.5">
              {isSubscribed ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 inline shrink-0" />
                  <span>ফোন অর্ডার পুশ অ্যালার্ট চালু আছে</span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-200/70 text-emerald-900">
                    {totalSubscribers}টি ডিভাইস যুক্ত
                  </span>
                </>
              ) : (
                <span>
                  মেসেঞ্জারের মতো ফোনে তাৎক্ষণিক অর্ডার নোটিফিকেশন পেতে অ্যালার্ট চালু করুন
                </span>
              )}
            </p>
            <p className="text-[11px] text-slate-600 mt-0.5">
              {permission === 'denied'
                ? '⚠️ ব্রাউজারে নোটিফিকেশন ব্লক করা আছে — অ্যাড্রেস বারের লক আইকন থেকে Notification Allow করুন।'
                : isSubscribed
                  ? 'ব্রাউজার বন্ধ থাকলেও বা ফোনের স্ক্রিন লক থাকলেও নতুন অর্ডার এলে রিং/নোটিফিকেশন আসবে।'
                  : 'ফোনের হোম স্ক্রিনে ইনস্টল করলে একদম অ্যাপের মতো নোটিফিকেশন ও দ্রুত অ্যাক্সেস পাবেন।'}
            </p>
          </div>
        </div>

        {/* Right action buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isStandalone && (
            <button
              type="button"
              onClick={handleInstallApp}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-emerald-300 hover:bg-emerald-100 text-emerald-900 text-xs font-bold transition-colors min-h-[36px]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>অ্যাপ ইনস্টল (Home Screen)</span>
            </button>
          )}

          {isSubscribed ? (
            <>
              <button
                type="button"
                onClick={handleSendTestPush}
                disabled={testLoading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#016831] hover:bg-[#014D24] text-white text-xs font-bold transition-colors disabled:opacity-60 min-h-[36px]"
              >
                {testLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>টেস্ট পুশ পাঠান</span>
              </button>
              <button
                type="button"
                onClick={handleDisablePush}
                disabled={actionLoading}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-red-50 hover:text-red-700 hover:border-red-200 text-slate-700 text-xs font-bold transition-colors min-h-[36px]"
                title="এই ডিভাইসে অ্যালার্ট বন্ধ করুন"
              >
                <BellOff className="w-3.5 h-3.5" />
                <span>বন্ধ</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleEnablePush}
              disabled={actionLoading}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#016831] hover:bg-[#014D24] text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-60 min-h-[36px]"
            >
              {actionLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <BellRing className="w-3.5 h-3.5 text-amber-300" />
              )}
              <span>অর্ডার পুশ অ্যালার্ট চালু করুন</span>
            </button>
          )}

          {isSubscribed && (
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              title="বার লুকান"
              aria-label="বার লুকান"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Manual install guide for iPhone Safari or Android Chrome when prompt isn't auto-triggered */}
      {showGuide && (
        <div className="max-w-7xl mx-auto mt-2.5 p-3 rounded-xl bg-white border border-emerald-200 text-xs text-slate-700 flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="font-bold text-emerald-900 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              হোম স্ক্রিনে অ্যাপ ইনস্টল করার সহজ নিয়ম:
            </p>
            {isIOS ? (
              <p>
                iPhone/iPad-এ <strong>Safari</strong> ব্রাউজারে নিচে{' '}
                <strong>Share (□↑)</strong> বাটনে ট্যাপ করুন →{' '}
                <strong>&quot;Add to Home Screen&quot;</strong> সিলেক্ট করুন। এরপর হোম স্ক্রিনের আইকন থেকে ওপেন করে{' '}
                <strong>&quot;অর্ডার পুশ অ্যালার্ট চালু করুন&quot;</strong> চাপুন।
              </p>
            ) : (
              <p>
                Android ফোনের <strong>Chrome</strong> ব্রাউজারে উপরে ডানদিকে{' '}
                <strong>থ্রি-ডট মেনু (⋮)</strong> চাপুন →{' '}
                <strong>&quot;Add to Home screen&quot;</strong> অথবা{' '}
                <strong>&quot;Install app&quot;</strong> সিলেক্ট করুন।
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowGuide(false)}
            className="text-slate-400 hover:text-slate-700 p-1 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
