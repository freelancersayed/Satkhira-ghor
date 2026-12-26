'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Truck,
  Wallet,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Search,
  Printer,
  Send,
  Settings,
  CheckSquare,
  Square,
  Loader2,
  Package,
  Banknote,
} from 'lucide-react';

const STATUS_BADGE_MAP = {
  in_review: { label: 'রিভিউতে আছে', cls: 'bg-blue-50 text-blue-800 border-blue-200' },
  pending: { label: 'পেন্ডিং (অপেক্ষমাণ)', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  in_transit: { label: 'পথে আছে (In-Transit)', cls: 'bg-purple-50 text-purple-800 border-purple-200' },
  delivered_approval_pending: { label: 'ডেলিভারি অনুমোদন বাকি', cls: 'bg-teal-50 text-teal-800 border-teal-200' },
  delivered: { label: 'ডেলিভার্ড', cls: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
  partial_delivered_approval_pending: { label: 'আংশিক ডেলিভারি বাকি', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  partial_delivered: { label: 'আংশিক ডেলিভারি', cls: 'bg-amber-100 text-amber-900 border-amber-300' },
  hold: { label: 'হোল্ড (Hold)', cls: 'bg-red-50 text-red-800 border-red-200' },
  cancelled_approval_pending: { label: 'বাতিল অনুমোদন বাকি', cls: 'bg-red-50 text-red-700 border-red-200' },
  cancelled: { label: 'বাতিল / রিটার্ন', cls: 'bg-red-100 text-red-900 border-red-300' },
};

export default function AdminSteadfastDashboardView({
  orders = [],
  onBookSingle,
  onSyncSingle,
  onSyncAll,
  onPrintOrder,
  onViewOrder,
  onOpenSettings,
  onRefreshOrders,
  showNotification,
  syncing = false,
  bookingLoading = false,
}) {
  const [subView, setSubView] = useState('parcels'); // 'parcels' | 'queue'
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedQueueIds, setSelectedQueueIds] = useState([]);
  const [bulkBooking, setBulkBooking] = useState(false);

  const [steadfastInfo, setSteadfastInfo] = useState({
    loading: true,
    hasKeys: false,
    enabled: false,
    balance: null,
    balanceError: '',
  });

  const fetchSteadfastSummary = useCallback(async (withBalance = true) => {
    try {
      setSteadfastInfo((prev) => ({ ...prev, loading: true }));
      const res = await fetch(
        `/api/admin/steadfast${withBalance ? '?checkBalance=1' : ''}`,
        { credentials: 'include' }
      );
      if (res.ok) {
        const data = await res.json();
        setSteadfastInfo({
          loading: false,
          hasKeys: Boolean(data.hasKeys),
          enabled: Boolean(data.enabled),
          balance:
            data.balance !== undefined && data.balance !== null
              ? Number(data.balance)
              : null,
          balanceError: data.balanceError || '',
        });
      } else {
        setSteadfastInfo((prev) => ({ ...prev, loading: false }));
      }
    } catch {
      setSteadfastInfo((prev) => ({ ...prev, loading: false }));
    }
  }, []);

  useEffect(() => {
    fetchSteadfastSummary(true);
  }, [fetchSteadfastSummary]);

  // Derived Courier Metrics
  const bookedOrders = useMemo(
    () => (orders || []).filter((o) => o?.courierBooking?.isBooked),
    [orders]
  );

  const readyToBookOrders = useMemo(
    () =>
      (orders || []).filter(
        (o) =>
          !o?.courierBooking?.isBooked &&
          ['pending', 'processing', 'hold'].includes(o.orderStatus)
      ),
    [orders]
  );

  const metrics = useMemo(() => {
    let activeTransit = 0;
    let delivered = 0;
    let holdOrCancelled = 0;
    let pendingCodAmount = 0;

    for (const o of bookedOrders) {
      const st = String(o.courierBooking?.status || 'in_review').toLowerCase();
      if (st === 'delivered') {
        delivered += 1;
      } else if (st === 'cancelled' || st === 'cancelled_approval_pending' || st === 'hold') {
        holdOrCancelled += 1;
      } else {
        activeTransit += 1;
        if (o.paymentStatus !== 'paid') {
          pendingCodAmount += Number(o.totalAmount || 0);
        }
      }
    }

    return {
      totalBooked: bookedOrders.length,
      readyCount: readyToBookOrders.length,
      activeTransit,
      delivered,
      holdOrCancelled,
      pendingCodAmount,
    };
  }, [bookedOrders, readyToBookOrders]);

  const filteredBooked = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookedOrders.filter((o) => {
      const st = String(o.courierBooking?.status || 'in_review').toLowerCase();
      if (statusFilter !== 'all') {
        if (statusFilter === 'transit') {
          if (['delivered', 'cancelled', 'cancelled_approval_pending', 'hold'].includes(st)) {
            return false;
          }
        } else if (statusFilter === 'issue') {
          if (!['cancelled', 'cancelled_approval_pending', 'hold'].includes(st)) {
            return false;
          }
        } else if (st !== statusFilter) {
          return false;
        }
      }

      if (!q) return true;
      return (
        String(o.orderNumber || '').toLowerCase().includes(q) ||
        String(o.customer?.name || '').toLowerCase().includes(q) ||
        String(o.customer?.phone || '').toLowerCase().includes(q) ||
        String(o.courierBooking?.trackingCode || '').toLowerCase().includes(q) ||
        String(o.courierBooking?.consignmentId || '').toLowerCase().includes(q)
      );
    });
  }, [bookedOrders, statusFilter, searchQuery]);

  const toggleSelectQueue = (orderId) => {
    setSelectedQueueIds((prev) =>
      prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]
    );
  };

  const toggleSelectAllQueue = () => {
    if (selectedQueueIds.length === readyToBookOrders.length) {
      setSelectedQueueIds([]);
    } else {
      setSelectedQueueIds(readyToBookOrders.map((o) => o._id));
    }
  };

  const handleBulkBook = async () => {
    if (selectedQueueIds.length === 0) return;
    try {
      setBulkBooking(true);
      const res = await fetch('/api/admin/steadfast', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ orderIds: selectedQueueIds }),
      });
      const data = await res.json();
      if (res.ok && data.bookedCount > 0) {
        showNotification?.(data.message, 'success');
        setSelectedQueueIds([]);
        await onRefreshOrders?.();
        setSubView('parcels');
      } else {
        showNotification?.(data.message || 'বাল্ক বুকিং ব্যর্থ হয়েছে', 'error');
      }
    } catch (err) {
      showNotification?.('বাল্ক বুকিং এরর: ' + err.message, 'error');
    } finally {
      setBulkBooking(false);
    }
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Top Hero / Connection & Portal Link Banner */}
      <div className="bg-gradient-to-r from-[#014D24] to-[#016831] text-white rounded-3xl p-5 sm:p-6 shadow-md flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-[#FAB116] text-xs font-black">
              <Truck className="w-3.5 h-3.5" />
              <span>Steadfast Courier Live Hub</span>
            </span>
            {steadfastInfo.hasKeys && steadfastInfo.enabled ? (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 border border-emerald-400/40 text-[11px] font-bold">
                ● API লাইভ সংযুক্ত
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-200 border border-amber-400/40 text-[11px] font-bold">
                API কী সেট করা নেই
              </span>
            )}
          </div>
          <h2 className="text-lg sm:text-xl font-black tracking-tight">
            কুরিয়ার ড্যাশবোর্ড ও লাইভ পার্সেল ম্যানেজার
          </h2>
          <p className="text-xs text-emerald-100/90 max-w-2xl">
            অ্যাডমিন প্যানেল থেকেই Steadfast ব্যালেন্স দেখুন, একসাথে একাধিক পার্সেল বুক করুন এবং প্রতিটি পার্সেলের লাইভ ডেলিভারি স্ট্যাটাস সিঙ্ক করুন।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              fetchSteadfastSummary(true);
              onSyncAll?.();
            }}
            disabled={syncing || steadfastInfo.loading}
            className="px-3.5 py-2.5 rounded-xl bg-[#FAB116] hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60 min-h-[42px]"
          >
            <RefreshCw className={`w-4 h-4 ${syncing || steadfastInfo.loading ? 'animate-spin' : ''}`} />
            <span>{syncing ? 'সিঙ্ক হচ্ছে...' : 'সব লাইভ স্ট্যাটাস সিঙ্ক'}</span>
          </button>

          <a
            href="https://steadfast.com.bd/user/dashboard"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs flex items-center gap-1.5 border border-white/20 min-h-[42px]"
          >
            <span>Steadfast পোর্টাল</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#FAB116]" />
          </a>

          <button
            type="button"
            onClick={() => onOpenSettings?.()}
            className="px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer min-h-[42px]"
            title="API Key ও Secret Key পরিবর্তন করুন"
          >
            <Settings className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">API সেটিংস</span>
          </button>
        </div>
      </div>

      {/* Warning if API Keys aren't saved yet */}
      {!steadfastInfo.loading && !steadfastInfo.enabled && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start sm:items-center gap-2.5 text-amber-950 font-bold">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <span>
              লাইভ পার্সেল বুকিং ও ব্যালেন্স দেখতে প্রথমে Steadfast API Key ও Secret Key যুক্ত করুন।
            </span>
          </div>
          <button
            type="button"
            onClick={() => onOpenSettings?.()}
            className="px-4 py-2 rounded-xl bg-[#016831] hover:bg-[#014D24] text-white font-bold shrink-0 cursor-pointer"
          >
            API কী যুক্ত করুন →
          </button>
        </div>
      )}

      {steadfastInfo.balanceError && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-3 text-xs text-red-700 font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{steadfastInfo.balanceError}</span>
        </div>
      )}

      {/* KPI Metrics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 border border-[#E8E2D5] shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600">
            <span>Steadfast ব্যালেন্স</span>
            <Wallet className="w-4 h-4 text-[#016831]" />
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono text-[#016831]">
            {steadfastInfo.loading
              ? '...'
              : steadfastInfo.balance !== null
                ? `৳${steadfastInfo.balance.toLocaleString('en-US')}`
                : '—'}
          </div>
          <p className="text-[11px] text-slate-400">
            উত্তোলনের জন্য Steadfast পোর্টাল ব্যবহার করুন
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#E8E2D5] shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600">
            <span>পথে / রিভিউতে আছে</span>
            <Clock className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-blue-700">
            {metrics.activeTransit} টি
          </div>
          <p className="text-[11px] text-slate-500 flex items-center gap-1">
            <Banknote className="w-3.5 h-3.5 text-amber-600" />
            <span>সম্ভাব্য COD: ৳{metrics.pendingCodAmount.toLocaleString('en-US')}</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#E8E2D5] shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600">
            <span>ডেলিভারি সম্পন্ন</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-emerald-700">
            {metrics.delivered} টি
          </div>
          <p className="text-[11px] text-slate-400">
            হোল্ড / বাতিল: {metrics.holdOrCancelled} টি
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#E8E2D5] shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600">
            <span>বুকিং বাকি (Queue)</span>
            <Package className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-amber-600">
            {metrics.readyCount} টি
          </div>
          <button
            type="button"
            onClick={() => setSubView('queue')}
            className="text-[11px] font-bold text-[#016831] underline cursor-pointer"
          >
            বাল্ক বুকিং দেখুন →
          </button>
        </div>
      </div>

      {/* Sub-view Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-[#E8E2D5] shadow-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubView('parcels')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              subView === 'parcels'
                ? 'bg-[#016831] text-white'
                : 'bg-stone-100 text-slate-700 hover:bg-stone-200'
            }`}
          >
            বুক করা পার্সেল ({bookedOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setSubView('queue')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              subView === 'queue'
                ? 'bg-[#016831] text-white'
                : 'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100'
            }`}
          >
            <span>বুকিংয়ের অপেক্ষায় ({readyToBookOrders.length})</span>
          </button>
        </div>

        {subView === 'parcels' && (
          <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
            <div className="relative min-w-[200px] flex-1 max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="অর্ডার, ট্র্যাকিং কোড বা ফোন..."
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#E8E2D5] text-xs outline-none focus:border-[#016831]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#E8E2D5] text-xs bg-white outline-none cursor-pointer font-semibold"
            >
              <option value="all">সব কুরিয়ার স্ট্যাটাস</option>
              <option value="transit">পথে / রিভিউতে (Active)</option>
              <option value="delivered">ডেলিভার্ড (Delivered)</option>
              <option value="issue">হোল্ড / বাতিল</option>
              <option value="in_review">In Review</option>
              <option value="pending">Pending</option>
              <option value="hold">Hold</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        )}

        {subView === 'queue' && readyToBookOrders.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSelectAllQueue}
              className="px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {selectedQueueIds.length === readyToBookOrders.length ? (
                <CheckSquare className="w-3.5 h-3.5 text-[#016831]" />
              ) : (
                <Square className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span>সব নির্বাচন</span>
            </button>

            <button
              type="button"
              onClick={handleBulkBook}
              disabled={selectedQueueIds.length === 0 || bulkBooking}
              className="px-4 py-2 rounded-xl bg-[#016831] hover:bg-[#014D24] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
            >
              {bulkBooking ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5 text-[#FAB116]" />
              )}
              <span>
                {bulkBooking
                  ? 'বুক হচ্ছে...'
                  : `নির্বাচিত (${selectedQueueIds.length}) Steadfast-এ পাঠান`}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* VIEW A: Booked Parcels Table */}
      {subView === 'parcels' && (
        <div className="bg-white rounded-3xl border border-[#E8E2D5] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#FDFBF7] text-[#016831] font-bold border-b border-[#E8E2D5]">
                <tr>
                  <th className="py-3 px-4">অর্ডার ও তারিখ</th>
                  <th className="py-3 px-4">গ্রাহক ও ঠিকানা</th>
                  <th className="py-3 px-4">ট্র্যাকিং ও CID</th>
                  <th className="py-3 px-4">COD / পেমেন্ট</th>
                  <th className="py-3 px-4">কুরিয়ার স্ট্যাটাস</th>
                  <th className="py-3 px-4 text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E2D5]">
                {filteredBooked.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center text-slate-400">
                      কোনো বুক করা Steadfast পার্সেল পাওয়া যায়নি। &quot;বুকিংয়ের অপেক্ষায়&quot; ট্যাব থেকে অর্ডার পাঠান।
                    </td>
                  </tr>
                ) : (
                  filteredBooked.map((order) => {
                    const stKey = String(
                      order.courierBooking?.status || 'in_review'
                    ).toLowerCase();
                    const badge = STATUS_BADGE_MAP[stKey] || {
                      label: stKey,
                      cls: 'bg-slate-100 text-slate-700 border-slate-200',
                    };
                    return (
                      <tr key={order._id} className="hover:bg-emerald-50/20">
                        <td className="py-3 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onViewOrder?.(order)}
                            className="font-mono font-bold text-[#016831] hover:underline cursor-pointer"
                          >
                            #{order.orderNumber}
                          </button>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {order.courierBooking?.bookedAt
                              ? new Date(order.courierBooking.bookedAt).toLocaleDateString('bn-BD')
                              : ''}
                          </div>
                        </td>
                        <td className="py-3 px-4 max-w-[240px]">
                          <div className="font-bold text-slate-900">
                            {order.customer?.name}
                          </div>
                          <div className="font-mono text-[11px] text-amber-800">
                            {order.customer?.phone}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate">
                            {[order.customer?.upazila, order.customer?.district, order.customer?.address]
                              .filter(Boolean)
                              .join(', ')}
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap font-mono">
                          <a
                            href={`https://steadfast.com.bd/t/${order.courierBooking?.trackingCode}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-[#016831] bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded border border-emerald-200"
                          >
                            <span>{order.courierBooking?.trackingCode}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                          {order.courierBooking?.consignmentId && (
                            <div className="text-[10px] text-slate-500 mt-0.5">
                              CID: {order.courierBooking.consignmentId}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {order.paymentStatus === 'paid' ? (
                            <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              ৳০ (PREPAID)
                            </span>
                          ) : (
                            <span className="font-mono font-black text-slate-900">
                              ৳{order.totalAmount}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold border ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                          <button
                            type="button"
                            onClick={() => onSyncSingle?.(order._id)}
                            disabled={syncing}
                            className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#016831] cursor-pointer"
                            title="লাইভ স্ট্যাটাস আপডেট করুন"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onPrintOrder?.(order)}
                            className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 cursor-pointer"
                            title="৪×৬ কুরিয়ার লেবেল ও ভাউচার প্রিন্ট করুন"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW B: Unbooked Orders Queue (Bulk / 1-click Send to Steadfast) */}
      {subView === 'queue' && (
        <div className="bg-white rounded-3xl border border-[#E8E2D5] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#FDFBF7] text-[#016831] font-bold border-b border-[#E8E2D5]">
                <tr>
                  <th className="py-3 px-4 w-10">
                    <button
                      type="button"
                      onClick={toggleSelectAllQueue}
                      className="cursor-pointer text-[#016831]"
                      aria-label="সব নির্বাচন"
                    >
                      {readyToBookOrders.length > 0 &&
                      selectedQueueIds.length === readyToBookOrders.length ? (
                        <CheckSquare className="w-4 h-4" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400" />
                      )}
                    </button>
                  </th>
                  <th className="py-3 px-4">অর্ডার নম্বর</th>
                  <th className="py-3 px-4">গ্রাহক ও ঠিকানা</th>
                  <th className="py-3 px-4">COD পরিমাণ</th>
                  <th className="py-3 px-4">অর্ডার স্ট্যাটাস</th>
                  <th className="py-3 px-4 text-right">১-ক্লিক বুকিং</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E2D5]">
                {readyToBookOrders.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center text-slate-400">
                      বুকিং করার মতো কোনো পেন্ডিং/প্রস্তুত অর্ডার বাকি নেই। সব অর্ডার বুক করা সম্পন্ন!
                    </td>
                  </tr>
                ) : (
                  readyToBookOrders.map((order) => {
                    const checked = selectedQueueIds.includes(order._id);
                    return (
                      <tr
                        key={order._id}
                        className={checked ? 'bg-emerald-50/40' : 'hover:bg-stone-50'}
                      >
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => toggleSelectQueue(order._id)}
                            className="cursor-pointer"
                          >
                            {checked ? (
                              <CheckSquare className="w-4 h-4 text-[#016831]" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400" />
                            )}
                          </button>
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-[#016831]">
                          #{order.orderNumber}
                        </td>
                        <td className="py-3 px-4 max-w-[260px]">
                          <div className="font-bold text-slate-900">
                            {order.customer?.name}{' '}
                            <span className="font-mono text-amber-800">
                              ({order.customer?.phone})
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {[
                              order.customer?.address,
                              order.customer?.upazila,
                              order.customer?.district,
                            ]
                              .filter(Boolean)
                              .join(', ')}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono font-black">
                          {order.paymentStatus === 'paid'
                            ? '৳০ (PAID)'
                            : `৳${order.totalAmount}`}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              order.orderStatus === 'hold'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {order.orderStatus}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onBookSingle?.(order._id)}
                            disabled={bookingLoading}
                            className="px-3 py-1.5 rounded-xl bg-[#016831] hover:bg-[#014D24] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <Truck className="w-3.5 h-3.5 text-[#FAB116]" />
                            <span>Steadfast-এ পাঠান</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
