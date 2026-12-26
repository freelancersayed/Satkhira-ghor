'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  User,
  Plus,
  Edit2,
  Trash2,
  CheckCircle,
  Clock,
  Truck,
  XCircle,
  AlertTriangle,
  AlertOctagon,
  Search,
  RefreshCw,
  LogOut,
  ExternalLink,
  ChevronRight,
  KeyRound,
  Eye,
  Filter,
  DollarSign,
  TrendingUp,
  Printer,
  Star,
  Tag,
  FileSpreadsheet,
  Volume2,
  VolumeX,
  Bell,
  Send,
  ShieldCheck,
  Check,
  X,
  Layers,
  FolderPlus,
  Flame,
  Palette,
  FileText,
  Sparkles,
  MapPin,
  Calendar,
  Info,
  Loader2,
  Phone,
  MessageSquare,
  ShoppingCart,
  Copy,
  Settings,
  ChevronLeft,
  Image as ImageIcon,
  CheckSquare,
  Square,
  ArrowUp,
  ArrowDown,
  ArrowUpToLine,
  ArrowDownToLine,
  GripVertical,
} from 'lucide-react';

import { useAuthStore } from '@/store/authStore';
import OrderInvoiceModal from '@/components/admin/OrderInvoiceModal';
import ImageUploadInput from '@/components/common/ImageUploadInput';
import CourierFraudBadge from '@/components/admin/CourierFraudBadge';
import CustomerSecurityCard from '@/components/admin/CustomerSecurityCard';
import SalesAnalyticsChart from '@/components/admin/SalesAnalyticsChart';
import SalesReportView from '@/components/admin/SalesReportView';
import CustomerCRMView from '@/components/admin/CustomerCRMView';
import CouponsAndCartView from '@/components/admin/CouponsAndCartView';
import BulkProductUploadModal from '@/components/admin/BulkProductUploadModal';
import ProductVariationEditor from '@/components/admin/ProductVariationEditor';
import ProductImageGalleryManager from '@/components/admin/ProductImageGalleryManager';
import AdminCategoriesView from '@/components/admin/AdminCategoriesView';
import AdminFlashSaleView from '@/components/admin/AdminFlashSaleView';
import AdminThemeView from '@/components/admin/AdminThemeView';
import AdminBannersView from '@/components/admin/AdminBannersView';
import AdminPagesView from '@/components/admin/AdminPagesView';
import AdminMediaView from '@/components/admin/AdminMediaView';
import AdminSettingsView from '@/components/admin/AdminSettingsView';
import IncompleteOrdersView from '@/components/admin/IncompleteOrdersView';
import AdminAICopilotModal from '@/components/admin/AdminAICopilotModal';
import AdminPushAlertControls from '@/components/admin/AdminPushAlertControls';
import AdminSteadfastDashboardView from '@/components/admin/AdminSteadfastDashboardView';
import {
  initAudioOnUserGesture,
  playCashRegisterSound,
  setMuted,
  isMuted,
} from '@/lib/audioAlert';

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, isLoading, logout, checkAuth, setUser } = useAuthStore();

  // Navigation tab: 'overview' | 'products' | 'orders' | 'reports' | 'crm' | 'marketing' | 'reviews'
  const [activeTab, setActiveTab] = useState('overview');
  const [authReady, setAuthReady] = useState(false);

  // Audio & Notification state
  const [audioMuted, setAudioMuted] = useState(false);
  const [newOrderAlert, setNewOrderAlert] = useState(null); // Floating push notification toast

  // Analytics Stats state
  const [statsData, setStatsData] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);

  // Products state
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [productCategory, setProductCategory] = useState('all');
  const [productStockFilter, setProductStockFilter] = useState('all'); // 'all' | 'low' | 'out'
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [aiCopilotOpen, setAiCopilotOpen] = useState(false);
  const [categoriesList, setCategoriesList] = useState([]);

  // Inline Quick-Add Category state inside Product Modal
  const [showInlineAddCat, setShowInlineAddCat] = useState(false);
  const [inlineCatData, setInlineCatData] = useState({
    name: '',
    nameEn: '',
    slug: '',
    icon: '🌿',
    image: '',
    description: '',
  });
  const [savingInlineCat, setSavingInlineCat] = useState(false);
  const [inlineCatError, setInlineCatError] = useState('');

  const effectiveCategories = useMemo(() => {
    return (categoriesList || []).filter(
      (c) => c && c.slug !== 'all' && c.id !== 'all'
    );
  }, [categoriesList]);

  // Clean, versatile Product Form state (No hardcoded honey or static defaults)
  const initialProductFormState = {
    name: '',
    nameEn: '',
    slug: '',
    category: '',
    categoryName: '',
    price: '',
    originalPrice: '',
    costPrice: '',
    sku: '',
    weight: '',
    status: 'active',
    displayOrder: '',
    seoTitle: '',
    seoDescription: '',
    imageAlt: '',
    unit: '',
    stock: 10,
    badge: '',
    badgeType: 'forest',
    image: '',
    images: [],
    shortDescription: '',
    description: '',
    origin: '',
    harvestDate: '',
    packaging: '',
    purityGuarantee: '',
    labCertificate: '',
    paymentTerms: '',
    storageTips: '',
    benefits: [],
    nutritionalInfo: {},
    specialFeatures: [],
    deliveryTimeline: '',
    hasVariations: false,
    variations: [],
  };

  // Product Pagination & Bulk Actions State
  const [productPage, setProductPage] = useState(1);
  const [productPageSize, setProductPageSize] = useState(20);
  const [selectedProductIds, setSelectedProductIds] = useState([]);
  const [bulkActionLoading, setBulkActionLoading] = useState(false);
  const [showBulkStockPrompt, setShowBulkStockPrompt] = useState(false);
  const [bulkStockInput, setBulkStockInput] = useState('');
  const [showBulkCatPrompt, setShowBulkCatPrompt] = useState(false);
  const [bulkCatInput, setBulkCatInput] = useState('');
  const [reorderingProducts, setReorderingProducts] = useState(false);
  const [draggedProdId, setDraggedProdId] = useState(null);
  const [dragOverProdId, setDragOverProdId] = useState(null);
  const [serialDrafts, setSerialDrafts] = useState({});

  const [productFormData, setProductFormData] = useState(initialProductFormState);
  const [productModalTab, setProductModalTab] = useState('basic'); // 'basic' | 'details' | 'benefits'
  const [newBenefitInput, setNewBenefitInput] = useState('');
  const [newFeatureInput, setNewFeatureInput] = useState('');
  const [newNutritionKey, setNewNutritionKey] = useState('');
  const [newNutritionValue, setNewNutritionValue] = useState('');

  // Orders state
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState('all');
  const [orderPaymentFilter, setOrderPaymentFilter] = useState('all');
  const [orderRiskFilter, setOrderRiskFilter] = useState('all');
  const [selectedOrderDetails, setSelectedOrderDetails] = useState(null);
  const [deleteOrderTarget, setDeleteOrderTarget] = useState(null);
  const [deletingOrder, setDeletingOrder] = useState(false);
  const [printingOrder, setPrintingOrder] = useState(null);
  const [bookingCourierLoading, setBookingCourierLoading] = useState(false);
  const [syncingCourier, setSyncingCourier] = useState(false);
  const [copiedTrx, setCopiedTrx] = useState(false);

  // Reviews state
  const [adminReviews, setAdminReviews] = useState([]);
  const [loadingAdminReviews, setLoadingAdminReviews] = useState(false);
  const [reviewSearch, setReviewSearch] = useState('');
  const [reviewFilterStatus, setReviewFilterStatus] = useState('all');

  // Password Change Modal state
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  // General Action feedback
  const [actionMessage, setActionMessage] = useState({ text: '', type: '' });

  // Live polling tracker
  const lastPolledRef = useRef(new Date().toISOString());

  // Role check helpers
  const isPrivileged = user && ['admin', 'manager', 'staff'].includes(user.role);
  const isManagerOrAdmin = user && ['admin', 'manager'].includes(user.role);
  const isAdmin = user && user.role === 'admin';

  useEffect(() => {
    checkAuth().finally(() => {
      setAuthReady(true);
    });
    // Initialize audio context on first user click/interaction
    initAudioOnUserGesture();

    // Support ?tab=theme or other tab deep linking
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      if (tabParam) {
        setActiveTab(tabParam);
      }
    }

    const handleCatUpdate = () => fetchCategories();
    if (typeof window !== 'undefined') {
      window.addEventListener('categories:updated', handleCatUpdate);
      return () => window.removeEventListener('categories:updated', handleCatUpdate);
    }
  }, [checkAuth]);

  // Close order details modal on ESC key and lock body scroll
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && selectedOrderDetails) {
        setSelectedOrderDetails(null);
      }
    };
    if (selectedOrderDetails) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedOrderDetails]);

  useEffect(() => {
    if (!isLoading && authReady) {
      if (!user) {
        router.push('/login?redirect=/admin');
      } else if (!isPrivileged) {
        router.push('/my-orders');
      } else {
        loadDashboardData();
      }
    }
  }, [user, isLoading, authReady, router]);

  // Real-time Live Orders Poller (1 to 2.5-second latency pipeline)
  useEffect(() => {
    if (!user || !isPrivileged) return;

    const interval = setInterval(async () => {
      try {
        const since = lastPolledRef.current;
        const res = await fetch(`/api/admin/live-orders?since=${encodeURIComponent(since)}`);
        if (res.ok) {
          const data = await res.json();
          if (data.serverTime) {
            lastPolledRef.current = data.serverTime;
          }

          if (data.newOrders && data.newOrders.length > 0) {
            // New orders received in real-time!
            const incoming = data.newOrders;

            // 1. Play Cash Register Chime Audio
            playCashRegisterSound();

            // 2. Prepend dynamically to top of Orders state
            setOrders((prev) => {
              const existingIds = new Set(prev.map((o) => o._id));
              const uniqueNew = incoming.filter((o) => !existingIds.has(o._id));
              return [...uniqueNew, ...prev];
            });

            // 3. Trigger modern push toast alert
            const latest = incoming[0];
            setNewOrderAlert({
              orderNumber: latest.orderNumber,
              customerName: latest.customer?.name || 'নতুন ক্রেতা',
              phone: latest.customer?.phone || '',
              totalAmount: latest.totalAmount,
              fraudRisk: latest.fraudRisk,
              itemsCount: latest.items?.length || 1,
            });

            // 4. Silently refresh stats
            fetchStats();
          }
        }
      } catch (err) {
        // network silent fallback
      }
    }, 2500);

    return () => clearInterval(interval);
  }, [user, isPrivileged]);

  const showNotification = (text, type = 'success') => {
    setActionMessage({ text, type });
    setTimeout(() => setActionMessage({ text: '', type: '' }), 4000);
  };

  const handleToggleMute = () => {
    const nextState = !audioMuted;
    setAudioMuted(nextState);
    setMuted(nextState);
    if (!nextState) {
      playCashRegisterSound();
    }
  };

  const loadDashboardData = async () => {
    await Promise.all([
      fetchStats(),
      fetchProducts(),
      fetchOrders(),
      fetchAdminReviews(),
      fetchCategories(),
    ]);
  };

  const fetchStats = async () => {
    try {
      setLoadingStats(true);
      const res = await fetch('/api/admin/stats');
      if (res.ok) {
        const data = await res.json();
        setStatsData(data);
      }
    } catch (e) {
      console.error('Fetch stats failed:', e);
    } finally {
      setLoadingStats(false);
    }
  };

  const fetchProducts = async () => {
    try {
      setLoadingProducts(true);
      const res = await fetch('/api/products?limit=150');
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products || []);
      }
    } catch (e) {
      console.error('Fetch products failed:', e);
    } finally {
      setLoadingProducts(false);
    }
  };

  const fetchOrders = async () => {
    try {
      setLoadingOrders(true);
      const res = await fetch('/api/orders?limit=150');
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
      }
    } catch (e) {
      console.error('Fetch orders failed:', e);
    } finally {
      setLoadingOrders(false);
    }
  };

  const fetchAdminReviews = async () => {
    try {
      setLoadingAdminReviews(true);
      const res = await fetch('/api/reviews?all=true');
      if (res.ok) {
        const data = await res.json();
        setAdminReviews(data.reviews || []);
      }
    } catch (e) {
      console.error('Fetch reviews failed:', e);
    } finally {
      setLoadingAdminReviews(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/categories');
      if (res.ok) {
        const data = await res.json();
        if (data.categories && Array.isArray(data.categories)) {
          setCategoriesList(data.categories);
        }
      }
    } catch (e) {
      console.error('Fetch categories failed:', e);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordError('');
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('নতুন পাসওয়ার্ড ও নিশ্চিত পাসওয়ার্ড মিলছে না।');
      return;
    }
    setChangingPassword(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPasswordError(data.message || 'পাসওয়ার্ড পরিবর্তন ব্যর্থ হয়েছে');
        return;
      }
      if (data.user) setUser(data.user);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordModalOpen(false);
      showNotification(data.message || 'পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে!', 'success');
    } catch (err) {
      setPasswordError('পাসওয়ার্ড পরিবর্তন করতে সমস্যা হয়েছে: ' + err.message);
    } finally {
      setChangingPassword(false);
    }
  };

  // One-click Parcel Booking to Couriers (Steadfast / Pathao)
  const handleBookCourier = async (orderId) => {
    try {
      setBookingCourierLoading(true);
      const res = await fetch(`/api/orders/${orderId}/book-courier`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courierName: 'Steadfast Courier' }),
      });
      const data = await res.json();
      if (res.ok) {
        showNotification(data.message, 'success');
        if (selectedOrderDetails && selectedOrderDetails._id === orderId) {
          setSelectedOrderDetails(data.order);
        }
        fetchOrders();
        fetchStats();
      } else {
        showNotification(data.message || 'বুকিং ব্যর্থ হয়েছে', 'error');
      }
    } catch (err) {
      showNotification('কুরিয়ার বুকিং এরর: ' + err.message, 'error');
    } finally {
      setBookingCourierLoading(false);
    }
  };

  // Live Steadfast Courier Status Sync (single order or all active parcels)
  const handleSyncSteadfastStatus = async (singleOrderId = null) => {
    try {
      setSyncingCourier(true);
      const res = singleOrderId
        ? await fetch(`/api/orders/${singleOrderId}/book-courier`, { credentials: 'include' })
        : await fetch('/api/admin/steadfast', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({}),
          });
      const data = await res.json();
      if (res.ok && data.success) {
        if (singleOrderId && data.order) {
          if (selectedOrderDetails && selectedOrderDetails._id === singleOrderId) {
            setSelectedOrderDetails(data.order);
          }
          showNotification(
            `লাইভ Steadfast স্ট্যাটাস: ${data.deliveryStatusLabel || data.deliveryStatus}`,
            'success'
          );
        } else {
          showNotification(data.message, 'success');
        }
        fetchOrders();
        fetchStats();
      } else {
        showNotification(data.message || 'লাইভ স্ট্যাটাস সিঙ্ক ব্যর্থ হয়েছে', 'error');
      }
    } catch (err) {
      showNotification('স্ট্যাটাস সিঙ্ক এরর: ' + err.message, 'error');
    } finally {
      setSyncingCourier(false);
    }
  };

  // Product Save (Create or Update with variation matrix)
  const handleSaveProduct = async (e) => {
    e.preventDefault();
    try {
      const isEdit = !!editingProduct;
      const url = isEdit
        ? `/api/products/${editingProduct._id || editingProduct.id}`
        : '/api/products';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productFormData),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'পণ্য সংরক্ষণ করা সম্ভব হয়নি');
      }

      showNotification(data.message, 'success');
      setProductModalOpen(false);
      setEditingProduct(null);
      fetchProducts();
      fetchStats();
    } catch (err) {
      showNotification(err.message, 'error');
    }
  };

  // Bulk actions on selected products
  const handleBulkAction = async (action, value) => {
    if (!selectedProductIds || selectedProductIds.length === 0) {
      showNotification('অন্তত একটি পণ্য নির্বাচন করুন', 'error');
      return;
    }

    try {
      setBulkActionLoading(true);
      const res = await fetch('/api/products/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          productIds: selectedProductIds,
          value,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'বাল্ক অ্যাকশন ব্যর্থ হয়েছে');
      }

      showNotification(data.message, 'success');
      setSelectedProductIds([]);
      setShowBulkStockPrompt(false);
      setShowBulkCatPrompt(false);
      fetchProducts();
      fetchStats();
    } catch (err) {
      showNotification(err.message, 'error');
    } finally {
      setBulkActionLoading(false);
    }
  };

  // Persist custom product display order to database
  const persistProductOrder = async (nextList) => {
    const normalized = nextList.map((p, idx) => ({ ...p, displayOrder: idx + 1 }));
    setProducts(normalized);
    setSerialDrafts({});

    try {
      setReorderingProducts(true);
      const orderedIds = normalized.map((p) => p._id || p.id).filter(Boolean);
      const res = await fetch('/api/products/reorder', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedIds }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'সিরিয়াল সংরক্ষণ করা যায়নি');
      }
      showNotification(data.message || 'পণ্যের সিরিয়াল আপডেট হয়েছে!', 'success');
    } catch (err) {
      showNotification(err.message, 'error');
      fetchProducts();
    } finally {
      setReorderingProducts(false);
    }
  };

  const handleMoveProduct = (prodId, direction) => {
    if (!isManagerOrAdmin || reorderingProducts) return;
    const currentIdx = products.findIndex((p) => (p._id || p.id) === prodId);
    if (currentIdx === -1) return;

    const nextList = [...products];
    const [moved] = nextList.splice(currentIdx, 1);

    if (direction === 'top') {
      nextList.unshift(moved);
    } else if (direction === 'bottom') {
      nextList.push(moved);
    } else if (direction === 'up') {
      const fIdx = filteredProducts.findIndex((p) => (p._id || p.id) === prodId);
      if (fIdx <= 0) return;
      const prevFilteredId = filteredProducts[fIdx - 1]._id || filteredProducts[fIdx - 1].id;
      const targetIdx = nextList.findIndex((p) => (p._id || p.id) === prevFilteredId);
      nextList.splice(Math.max(0, targetIdx), 0, moved);
    } else if (direction === 'down') {
      const fIdx = filteredProducts.findIndex((p) => (p._id || p.id) === prodId);
      if (fIdx === -1 || fIdx >= filteredProducts.length - 1) return;
      const nextFilteredId = filteredProducts[fIdx + 1]._id || filteredProducts[fIdx + 1].id;
      const targetIdx = nextList.findIndex((p) => (p._id || p.id) === nextFilteredId);
      nextList.splice(targetIdx + 1, 0, moved);
    }

    persistProductOrder(nextList);
  };

  const handleJumpToPosition = (prodId, targetRank) => {
    if (!isManagerOrAdmin || reorderingProducts) return;
    const parsed = parseInt(String(targetRank).replace(/[^0-9]/g, ''), 10);
    if (isNaN(parsed)) {
      setSerialDrafts({});
      return;
    }

    const currentIdx = products.findIndex((p) => (p._id || p.id) === prodId);
    if (currentIdx === -1) return;

    const clampedIdx = Math.max(0, Math.min(products.length - 1, parsed - 1));
    if (clampedIdx === currentIdx) {
      setSerialDrafts({});
      return;
    }

    const nextList = [...products];
    const [moved] = nextList.splice(currentIdx, 1);
    nextList.splice(clampedIdx, 0, moved);
    persistProductOrder(nextList);
  };

  const handleRowDrop = (targetProdId) => {
    setDragOverProdId(null);
    if (!draggedProdId || draggedProdId === targetProdId || !isManagerOrAdmin || reorderingProducts) {
      setDraggedProdId(null);
      return;
    }
    const fromIdx = products.findIndex((p) => (p._id || p.id) === draggedProdId);
    const toIdx = products.findIndex((p) => (p._id || p.id) === targetProdId);
    setDraggedProdId(null);
    if (fromIdx === -1 || toIdx === -1) return;

    const nextList = [...products];
    const [moved] = nextList.splice(fromIdx, 1);
    nextList.splice(toIdx, 0, moved);
    persistProductOrder(nextList);
  };

  // Inline Quick-Add Category inside Product Modal
  const handleSaveInlineCategory = async () => {
    if (!inlineCatData.name || !inlineCatData.name.trim()) {
      setInlineCatError('ক্যাটাগরির বাংলা নাম লিখুন');
      return;
    }

    try {
      setSavingInlineCat(true);
      setInlineCatError('');

      const cleanName = inlineCatData.name.trim();
      const cleanNameEn = (inlineCatData.nameEn || cleanName).trim();
      const generatedSlug = (inlineCatData.slug || cleanNameEn || cleanName)
        .toLowerCase()
        .replace(/[^a-z0-9\u0980-\u09FF-]+/g, '-')
        .replace(/^-+|-+$/g, '');

      const payload = {
        name: cleanName,
        nameEn: cleanNameEn,
        slug: generatedSlug,
        icon: inlineCatData.icon || '🌿',
        image: inlineCatData.image || '',
        description: inlineCatData.description || '',
      };

      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'ক্যাটাগরি তৈরি করা সম্ভব হয়নি');
      }

      // Update categories list in state
      if (Array.isArray(data.categories)) {
        setCategoriesList(data.categories);
      } else {
        setCategoriesList((prev) => [...prev, payload]);
      }

      // Automatically select this newly created category in the active product form!
      setProductFormData((prev) => ({
        ...prev,
        category: payload.slug,
        categoryName: payload.name,
      }));

      // Reset inline form & close
      setInlineCatData({
        name: '',
        nameEn: '',
        slug: '',
        icon: '🌿',
        image: '',
        description: '',
      });
      setShowInlineAddCat(false);
      showNotification(`"${payload.name}" ক্যাটাগরি তৈরি ও নির্বাচিত হয়েছে!`, 'success');

      // Dispatch real-time event for Header, CategorySection, Showcase across site
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('categories:updated', { detail: payload }));
      }
    } catch (err) {
      setInlineCatError(err.message);
    } finally {
      setSavingInlineCat(false);
    }
  };

  // Open Edit Product Modal
  const handleOpenEditProduct = (prod) => {
    setEditingProduct(prod);
    setProductModalTab('basic');
    setNewBenefitInput('');
    setNewFeatureInput('');
    setNewNutritionKey('');
    setNewNutritionValue('');
    setShowInlineAddCat(false);
    setInlineCatError('');
    setProductFormData({
      name: prod.name || '',
      nameEn: prod.nameEn || '',
      slug: prod.slug || '',
      category: prod.category || (effectiveCategories[0]?.slug || ''),
      categoryName: prod.categoryName || (effectiveCategories.find((c) => (c.slug || c.id) === prod.category)?.name) || '',
      price: prod.price || '',
      originalPrice: prod.originalPrice || '',
      costPrice: prod.costPrice !== undefined && prod.costPrice !== null ? prod.costPrice : '',
      sku: prod.sku || '',
      weight: prod.weight || '',
      status: prod.status || 'active',
      displayOrder:
        prod.displayOrder !== undefined && prod.displayOrder !== null && Number(prod.displayOrder) < 100000
          ? prod.displayOrder
          : '',
      seoTitle: prod.seoTitle || '',
      seoDescription: prod.seoDescription || '',
      imageAlt: prod.imageAlt || '',
      unit: prod.unit || '',
      stock: prod.stock !== undefined ? prod.stock : 10,
      badge: prod.badge || '',
      badgeType: prod.badgeType || 'forest',
      image: prod.image || '',
      images: Array.isArray(prod.images) && prod.images.length > 0 ? prod.images : (prod.image ? [prod.image] : []),
      shortDescription: prod.shortDescription || '',
      description: prod.description || '',
      origin: prod.origin || '',
      harvestDate: prod.harvestDate || '',
      packaging: prod.packaging || '',
      purityGuarantee: prod.purityGuarantee || '',
      labCertificate: prod.labCertificate || '',
      paymentTerms: prod.paymentTerms || '',
      storageTips: prod.storageTips || '',
      benefits: Array.isArray(prod.benefits) ? [...prod.benefits] : [],
      nutritionalInfo: prod.nutritionalInfo && typeof prod.nutritionalInfo === 'object' ? { ...prod.nutritionalInfo } : {},
      specialFeatures: Array.isArray(prod.specialFeatures) ? [...prod.specialFeatures] : [],
      deliveryTimeline: prod.deliveryTimeline || '',
      hasVariations: !!prod.hasVariations,
      variations: prod.variations || [],
    });
    setProductModalOpen(true);
  };

  // Product specification and nutrition helpers
  const handleAddBenefit = (benefitText) => {
    const text = (benefitText || newBenefitInput).trim();
    if (!text) return;
    if (productFormData.benefits.includes(text)) return;
    setProductFormData((prev) => ({
      ...prev,
      benefits: [...prev.benefits, text],
    }));
    setNewBenefitInput('');
  };

  const handleRemoveBenefit = (index) => {
    setProductFormData((prev) => ({
      ...prev,
      benefits: prev.benefits.filter((_, i) => i !== index),
    }));
  };

  const handleAddFeature = (featureText) => {
    const text = (featureText || newFeatureInput).trim();
    if (!text) return;
    if (productFormData.specialFeatures.includes(text)) return;
    setProductFormData((prev) => ({
      ...prev,
      specialFeatures: [...prev.specialFeatures, text],
    }));
    setNewFeatureInput('');
  };

  const handleRemoveFeature = (index) => {
    setProductFormData((prev) => ({
      ...prev,
      specialFeatures: prev.specialFeatures.filter((_, i) => i !== index),
    }));
  };

  const handleAddNutrition = () => {
    const key = newNutritionKey.trim();
    const val = newNutritionValue.trim();
    if (!key || !val) return;
    setProductFormData((prev) => ({
      ...prev,
      nutritionalInfo: {
        ...(prev.nutritionalInfo || {}),
        [key]: val,
      },
    }));
    setNewNutritionKey('');
    setNewNutritionValue('');
  };

  const handleRemoveNutrition = (key) => {
    setProductFormData((prev) => {
      const updated = { ...(prev.nutritionalInfo || {}) };
      delete updated[key];
      return { ...prev, nutritionalInfo: updated };
    });
  };

  const handleLoadSampleNutrition = () => {
    setProductFormData((prev) => ({
      ...prev,
      nutritionalInfo: {
        'এনার্জি / শক্তি': '৩২০ kcal',
        'প্রাকৃতিক শর্করা': '৮০ গ্রাম',
        'প্রোটিন': '০.৩ গ্রাম',
        'ফ্যাট / চর্বি': '০ গ্রাম',
        'ভিটামিন ও খনিজ': 'প্রাকৃতিক অ্যান্টিঅক্সিডেন্ট ও এনজাইম',
      },
    }));
  };

  // Delete Product
  const handleDeleteProduct = async (prodId, prodName) => {
    if (!confirm(`আপনি কি নিশ্চিত যে "${prodName}" পণ্যটি মুছে ফেলতে চান?`)) return;

    try {
      const res = await fetch(`/api/products/${prodId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok) {
        showNotification('পণ্যটি সফলভাবে মুছে ফেলা হয়েছে', 'success');
        fetchProducts();
        fetchStats();
      } else {
        showNotification(data.message, 'error');
      }
    } catch (err) {
      showNotification('পণ্য মুছতে সমস্যা হয়েছে: ' + err.message, 'error');
    }
  };

  // Update Order Status (including Hold, Processing, Shipped, Delivered, Cancelled)
  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderStatus: newStatus }),
      });
      const data = await res.json();
      if (res.ok) {
        showNotification(`অর্ডার স্ট্যাটাস "${newStatus}" এ পরিবর্তন করা হয়েছে`, 'success');
        fetchOrders();
        fetchStats();
        fetchProducts(); // Ensures stock is immediately synced in admin UI
        if (selectedOrderDetails && selectedOrderDetails._id === orderId) {
          setSelectedOrderDetails((prev) => ({
            ...prev,
            orderStatus: newStatus,
          }));
        }
      } else {
        showNotification(data.message, 'error');
      }
    } catch (err) {
      showNotification('স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে', 'error');
    }
  };

  // Quick Payment Status Toggle (Unpaid / Paid)
  const handleUpdatePaymentStatus = async (orderId, newPaymentStatus) => {
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentStatus: newPaymentStatus }),
      });
      const data = await res.json();
      if (res.ok) {
        showNotification(
          `পেমেন্ট স্ট্যাটাস "${newPaymentStatus === 'paid' ? 'পরিশোধিত' : 'বকেয়া'}" করা হয়েছে`,
          'success'
        );
        fetchOrders();
        fetchStats();
        if (selectedOrderDetails && selectedOrderDetails._id === orderId) {
          setSelectedOrderDetails((prev) => ({
            ...prev,
            paymentStatus: newPaymentStatus,
          }));
        }
      } else {
        showNotification(data.message, 'error');
      }
    } catch (err) {
      showNotification('পেমেন্ট স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে', 'error');
    }
  };

  // Open custom confirmation modal before deleting an order (avoids suppressed native confirm dialogs)
  const handleDeleteOrder = (orderId, orderNum, orderStatus = '') => {
    if (!orderId) return;
    setDeleteOrderTarget({
      id: orderId,
      orderNumber: orderNum || orderId,
      orderStatus,
    });
  };

  const confirmDeleteOrder = async () => {
    if (!deleteOrderTarget || deletingOrder) return;
    const { id: orderId } = deleteOrderTarget;
    setDeletingOrder(true);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json();
      if (res.ok) {
        showNotification(data.message || 'অর্ডারটি সফলভাবে ডিলিট করা হয়েছে', 'success');
        setOrders((prev) => prev.filter((o) => (o._id || o.orderNumber) !== orderId && o.orderNumber !== orderId));
        if (selectedOrderDetails && (selectedOrderDetails._id === orderId || selectedOrderDetails.orderNumber === orderId)) {
          setSelectedOrderDetails(null);
        }
        setDeleteOrderTarget(null);
        fetchOrders();
        fetchStats();
        fetchProducts();
      } else {
        showNotification(data.message || 'অর্ডার ডিলিট করা যায়নি', 'error');
      }
    } catch (err) {
      showNotification('অর্ডার ডিলিট করতে সমস্যা হয়েছে: ' + err.message, 'error');
    } finally {
      setDeletingOrder(false);
    }
  };

  if (!authReady || isLoading || !user || !isPrivileged) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDFBF7]">
        <div className="w-10 h-10 border-4 border-[#016831] border-t-[#F59E0B] rounded-full animate-spin" />
      </div>
    );
  }

  // Filter products
  const filteredProducts = products.filter((p) => {
    const q = (productSearch || '').trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name?.toLowerCase().includes(q) ||
      p.nameEn?.toLowerCase().includes(q) ||
      p.slug?.toLowerCase().includes(q) ||
      p.category?.toLowerCase().includes(q) ||
      p.categoryName?.toLowerCase().includes(q);

    let matchesCat = productCategory === 'all';
    if (!matchesCat) {
      const selectedCat = categoriesList.find((c) => (c.slug || c.id) === productCategory);
      const catSlug = selectedCat?.slug?.toLowerCase()?.trim() || '';
      const catId = selectedCat?.id?.toLowerCase()?.trim() || '';
      const catName = selectedCat?.name?.toLowerCase()?.trim() || '';
      const norm = (s) => (s ? s.replace(/[^a-z0-9]/g, '') : '');
      const pCat = p.category?.toLowerCase()?.trim() || '';
      const pName = p.categoryName?.toLowerCase()?.trim() || '';
      const target = productCategory.toLowerCase().trim();

      matchesCat =
        pCat === target ||
        pName === target ||
        pName.includes(target) ||
        (selectedCat && (
          (catSlug && pCat === catSlug) ||
          (catId && pCat === catId) ||
          (catSlug && norm(catSlug) && (norm(catSlug).includes(norm(pCat)) || norm(pCat).includes(norm(catSlug)))) ||
          (catName && (pCat === catName || pName === catName || pName.includes(catName) || catName.includes(pName)))
        ));
    }

    const stockVal = p.stock !== undefined ? p.stock : 10;
    const matchesStock =
      productStockFilter === 'all'
        ? true
        : productStockFilter === 'low'
          ? stockVal > 0 && stockVal <= 5
          : stockVal <= 0;
    return matchesSearch && matchesCat && matchesStock;
  });

  // Product Pagination computation
  const totalProductPages = Math.max(1, Math.ceil(filteredProducts.length / productPageSize));
  const safeProductPage = Math.min(productPage, totalProductPages);
  const paginatedProducts = filteredProducts.slice(
    (safeProductPage - 1) * productPageSize,
    safeProductPage * productPageSize
  );

  const allCurrentPageSelected =
    paginatedProducts.length > 0 &&
    paginatedProducts.every((p) => selectedProductIds.includes(p._id || p.id));

  // Enhanced Multi-Criteria Filter for Orders (Bengali numerals normalization, phone, items, city, risk, payment)
  const normalizeDigits = (str) =>
    (str || '')
      .toLowerCase()
      .replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d))
      .trim();

  const cleanSearch = normalizeDigits(orderSearch).replace(/^#/, '');

  const filteredOrders = orders.filter((o) => {
    const orderNum = normalizeDigits(o.orderNumber);
    const custPhone = normalizeDigits(o.customer?.phone).replace(/[^0-9]/g, '');
    const custName = (o.customer?.name || '').toLowerCase();
    const custCity = (o.customer?.city || '').toLowerCase();
    const itemMatch = o.items?.some((it) => (it.name || '').toLowerCase().includes(cleanSearch));

    const matchesSearch =
      !cleanSearch ||
      orderNum.includes(cleanSearch) ||
      custPhone.includes(cleanSearch) ||
      custName.includes(cleanSearch) ||
      custCity.includes(cleanSearch) ||
      itemMatch;

    const matchesStatus = orderFilter === 'all' || o.orderStatus === orderFilter;
    const matchesPayment = orderPaymentFilter === 'all' || o.paymentStatus === orderPaymentFilter;
    const matchesRisk = orderRiskFilter === 'all' || o.fraudRisk === orderRiskFilter;

    return matchesSearch && matchesStatus && matchesPayment && matchesRisk;
  });

  const stats = statsData?.stats;

  return (
    <div className="min-h-screen bg-[#FDFBF7] flex flex-col text-slate-900">
      {/* ================= ADMIN TOP NAVIGATION ================= */}
      <header className="bg-[#014D24] text-white sticky top-0 z-40 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-[#F59E0B] text-slate-950 font-serif font-black text-xl flex items-center justify-center">
                স
              </div>
              <div>
                <span className="font-bold text-base sm:text-lg tracking-tight">
                  সাতক্ষীরা ঘর
                </span>
                <span className="hidden sm:inline-block ml-2 text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-white/10 text-[#F59E0B]">
                  {isAdmin ? 'এডমিন (Admin)' : user.role === 'manager' ? 'ম্যানেজার (Manager)' : 'স্টাফ (Staff)'}
                </span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 text-xs">
            {/* Live Audio Engine Toggle */}
            <button
              onClick={handleToggleMute}
              title={audioMuted ? 'সাউন্ড নিঃশব্দ আছে (চালু করতে ক্লিক করুন)' : 'লাইভ সাউন্ড সক্রিয় আছে'}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition-all ${audioMuted
                  ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                }`}
            >
              {audioMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-amber-400 animate-pulse" />}
              <span className="hidden md:inline">{audioMuted ? 'সাউন্ড বন্ধ' : 'লাইভ অডিও চালু'}</span>
            </button>

            {/* Test sound button */}
            <button
              onClick={() => playCashRegisterSound()}
              title="ক্যাশ রেজিস্টার সাউন্ড টেস্ট করুন"
              className="hidden lg:flex items-center gap-1 px-2.5 py-1.5 bg-white/10 hover:bg-white/20 rounded-xl text-amber-300 font-bold transition-colors"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>টেস্ট</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPasswordError('');
                setPasswordModalOpen(true);
              }}
              title="অ্যাডমিন পাসওয়ার্ড পরিবর্তন করুন"
              className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 bg-white/10 hover:bg-white/20 rounded-xl transition-colors text-amber-300 font-bold cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>পাসওয়ার্ড</span>
            </button>

            <Link
              href="/"
              target="_blank"
              className="flex items-center gap-1 px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
            >
              <span className="hidden sm:inline">ওয়েবসাইট</span>
              <ExternalLink className="w-3 h-3 text-[#F59E0B]" />
            </Link>

            <button
              onClick={async () => {
                await logout();
                router.push('/login');
              }}
              className="flex items-center gap-1 px-3 py-1.5 bg-red-600/80 hover:bg-red-600 rounded-xl transition-colors font-bold"
            >
              <LogOut className="w-3 h-3" />
              <span className="hidden sm:inline">লগআউট</span>
            </button>
          </div>
        </div>
      </header>

      {/* ================= PWA INSTALL & PHONE PUSH ALERT BAR ================= */}
      <AdminPushAlertControls
        onNotify={(text, type) => {
          setActionMessage({ text, type });
          setTimeout(() => setActionMessage({ text: '', type: '' }), 5000);
        }}
      />

      {/* ================= REAL-TIME PUSH NOTIFICATION TOAST ================= */}
      {newOrderAlert && (
        <div className="fixed top-20 right-4 z-50 max-w-sm w-full bg-[#014D24] text-white p-4 rounded-3xl shadow-2xl border-2 border-[#F59E0B] animate-in slide-in-from-top-4 space-y-2">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-emerald-400 animate-ping" />
              <h4 className="font-black text-sm text-[#F59E0B] flex items-center gap-1">
                <span>নতুন অর্ডার এসেছে! 🎉</span>
              </h4>
            </div>
            <button
              onClick={() => setNewOrderAlert(null)}
              className="text-white/60 hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="text-xs space-y-1">
            <div className="flex justify-between font-mono font-bold">
              <span>#{newOrderAlert.orderNumber}</span>
              <span className="text-amber-400 text-sm">৳{newOrderAlert.totalAmount}</span>
            </div>
            <div className="text-emerald-200">
              {newOrderAlert.customerName} ({newOrderAlert.phone})
            </div>
            <div className="pt-1 flex items-center justify-between text-[11px]">
              <CourierFraudBadge fraudRisk={newOrderAlert.fraudRisk} compact={true} />
              <button
                onClick={() => {
                  setActiveTab('orders');
                  setOrderSearch(newOrderAlert.orderNumber);
                  setNewOrderAlert(null);
                }}
                className="font-bold underline text-amber-300"
              >
                অর্ডারটি দেখুন →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Action Notification Alert */}
      {actionMessage.text && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-xl text-xs font-bold transition-all flex items-center gap-2 ${actionMessage.type === 'error' ? 'bg-red-600 text-white' : 'bg-[#016831] text-white'
            }`}
        >
          <CheckCircle className="w-4 h-4 text-[#F59E0B]" />
          <span>{actionMessage.text}</span>
        </div>
      )}

      {/* Main Admin Workspace */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 w-full space-y-6">
        {/* Low Stock Automated Warning Banner (Requirement 5) */}
        {(stats?.lowStockProducts > 0 || stats?.outOfStockProducts > 0) && (
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 text-amber-900 font-bold">
              <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
              <span>
                ইনভেন্টরি সতর্কতা: {stats?.lowStockProducts || 0} টি পণ্যে স্টক ৫ এর নিচে রয়েছে এবং {stats?.outOfStockProducts || 0} টি পণ্য স্টক-আউট!
              </span>
            </div>
            <button
              onClick={() => {
                setActiveTab('products');
                setProductStockFilter('low');
              }}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold transition-all whitespace-nowrap"
            >
              লো-স্টক পণ্য দেখুন →
            </button>
          </div>
        )}

        {/* High Risk Hold Orders Alert */}
        {(stats?.holdOrders > 0) && (
          <div className="bg-red-50 border border-red-300 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 text-red-900 font-bold">
              <AlertOctagon className="w-5 h-5 text-red-600 flex-shrink-0 animate-pulse" />
              <span>
                অ্যান্টি-ফ্রড ইঞ্জিন সতর্কতা: {stats.holdOrders} টি অর্ডার উচ্চ ঝুঁকির কারণে স্বয়ংক্রিয়ভাবে হোল্ডে রাখা হয়েছে।
              </span>
            </div>
            <button
              onClick={() => {
                setActiveTab('orders');
                setOrderFilter('hold');
              }}
              className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition-all whitespace-nowrap"
            >
              হোল্ড অর্ডার রিভিউ করুন →
            </button>
          </div>
        )}

        {/* ================= NAVIGATION TABS BAR ================= */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2 sm:p-2.5 rounded-2xl border border-[#E8E2D5] shadow-sm">
          <div className="flex items-center gap-1 sm:gap-2 flex-wrap">
            <button
              onClick={() => setActiveTab('overview')}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeTab === 'overview'
                  ? 'bg-[#016831] text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#016831] hover:bg-emerald-50/50'
                }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>ওভারভিউ</span>
            </button>

            <button
              onClick={() => setActiveTab('orders')}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeTab === 'orders'
                  ? 'bg-[#016831] text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#016831] hover:bg-emerald-50/50'
                }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>অর্ডার সমূহ ({orders.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('courier')}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeTab === 'courier'
                  ? 'bg-[#016831] text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#016831] hover:bg-emerald-50/50'
                }`}
            >
              <Truck className="w-4 h-4 text-emerald-500" />
              <span>Steadfast কুরিয়ার</span>
            </button>

            <button
              onClick={() => setActiveTab('incomplete-orders')}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeTab === 'incomplete-orders'
                  ? 'bg-[#016831] text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#016831] hover:bg-emerald-50/50'
                }`}
            >
              <ShoppingCart className="w-4 h-4 text-amber-500" />
              <span>অসম্পূর্ণ অর্ডার</span>
            </button>

            <button
              onClick={() => setActiveTab('products')}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeTab === 'products'
                  ? 'bg-[#016831] text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#016831] hover:bg-emerald-50/50'
                }`}
            >
              <Package className="w-4 h-4" />
              <span>পণ্য ও ইনভেন্টরি ({products.length})</span>
            </button>

            {/* RBAC: Sales Report restricted to Admin & Manager */}
            {isManagerOrAdmin && (
              <button
                onClick={() => setActiveTab('reports')}
                className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeTab === 'reports'
                    ? 'bg-[#016831] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#016831] hover:bg-emerald-50/50'
                  }`}
              >
                <DollarSign className="w-4 h-4 text-[#F59E0B]" />
                <span>সেলস রিপোর্ট</span>
              </button>
            )}

            {/* RBAC: Customer CRM restricted to Admin & Manager */}
            {isManagerOrAdmin && (
              <button
                onClick={() => setActiveTab('crm')}
                className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeTab === 'crm'
                    ? 'bg-[#016831] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#016831] hover:bg-emerald-50/50'
                  }`}
              >
                <Users className="w-4 h-4" />
                <span>কাস্টমার CRM ও LTV</span>
              </button>
            )}

            {/* RBAC: Marketing & Coupons */}
            {isManagerOrAdmin && (
              <button
                onClick={() => setActiveTab('marketing')}
                className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeTab === 'marketing'
                    ? 'bg-[#016831] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#016831] hover:bg-emerald-50/50'
                  }`}
              >
                <Tag className="w-4 h-4" />
                <span>কুপন ও কার্ট</span>
              </button>
            )}

            {/* RBAC: Dynamic Category Management */}
            {isManagerOrAdmin && (
              <button
                onClick={() => setActiveTab('categories')}
                className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeTab === 'categories'
                    ? 'bg-[#016831] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#016831] hover:bg-emerald-50/50'
                  }`}
              >
                <FolderPlus className="w-4 h-4 text-[#FAB116]" />
                <span>ক্যাটাগরি সমূহ</span>
              </button>
            )}

            {/* RBAC: Flash Sale & Dhamaka Offer Management */}
            {isManagerOrAdmin && (
              <button
                onClick={() => setActiveTab('flash-sale')}
                className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeTab === 'flash-sale'
                    ? 'bg-[#016831] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#016831] hover:bg-emerald-50/50'
                  }`}
              >
                <Flame className="w-4 h-4 text-red-500 fill-current" />
                <span>ধামাকা অফার</span>
              </button>
            )}

            {/* RBAC: Dynamic Theme & Color Customizer */}
            {isManagerOrAdmin && (
              <button
                onClick={() => setActiveTab('theme')}
                className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeTab === 'theme'
                    ? 'bg-[#016831] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#016831] hover:bg-emerald-50/50'
                  }`}
              >
                <Palette className="w-4 h-4 text-[#FAB116]" />
                <span>কালার ও থিম</span>
              </button>
            )}

            {/* RBAC: Banner & Homepage Management */}
            {isManagerOrAdmin && (
              <button
                onClick={() => setActiveTab('banners')}
                className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeTab === 'banners'
                    ? 'bg-[#016831] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#016831] hover:bg-emerald-50/50'
                  }`}
              >
                <Layers className="w-4 h-4 text-[#FAB116]" />
                <span>ব্যানার ও হোমপেজ</span>
              </button>
            )}

            {/* RBAC: Pages & Policies Editor */}
            {isManagerOrAdmin && (
              <button
                onClick={() => setActiveTab('pages')}
                className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeTab === 'pages'
                    ? 'bg-[#016831] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#016831] hover:bg-emerald-50/50'
                  }`}
              >
                <FileText className="w-4 h-4 text-[#FAB116]" />
                <span>পেজ ও পলিসি</span>
              </button>
            )}

            {/* RBAC: Media Library */}
            {isManagerOrAdmin && (
              <button
                onClick={() => setActiveTab('media')}
                className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeTab === 'media'
                    ? 'bg-[#016831] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#016831] hover:bg-emerald-50/50'
                  }`}
              >
                <ImageIcon className="w-4 h-4 text-[#FAB116]" />
                <span>মিডিয়া লাইব্রেরি</span>
              </button>
            )}

            {/* RBAC: Website & Store Settings */}
            {isManagerOrAdmin && (
              <button
                onClick={() => setActiveTab('settings')}
                className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeTab === 'settings'
                    ? 'bg-[#016831] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#016831] hover:bg-emerald-50/50'
                  }`}
              >
                <Settings className="w-4 h-4 text-[#FAB116]" />
                <span>ওয়েবসাইট সেটিংস</span>
              </button>
            )}

            <button
              onClick={() => setActiveTab('reviews')}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeTab === 'reviews'
                  ? 'bg-[#016831] text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#016831] hover:bg-emerald-50/50'
                }`}
            >
              <Star className="w-4 h-4 text-[#F59E0B] fill-current" />
              <span>লাইভ রিভিউ ({adminReviews.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadDashboardData}
              className="p-2 text-slate-500 hover:text-[#016831] hover:bg-emerald-50 rounded-xl transition-colors"
              title="তথ্য রিফ্রেশ করুন"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            {activeTab === 'products' && isManagerOrAdmin && (
              <>
                <button
                  onClick={() => setBulkModalOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-2 bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs rounded-xl transition-all shadow-sm"
                >
                  <FileSpreadsheet className="w-4 h-4 text-[#F59E0B]" />
                  <span className="hidden sm:inline">বাল্ক আপলোড (CSV)</span>
                </button>

                <button
                  onClick={() => {
                    const firstValidCat = effectiveCategories[0];
                    setEditingProduct(null);
                    setProductModalTab('basic');
                    setNewBenefitInput('');
                    setNewFeatureInput('');
                    setNewNutritionKey('');
                    setNewNutritionValue('');
                    setShowInlineAddCat(false);
                    setInlineCatError('');
                    setProductFormData({
                      ...initialProductFormState,
                      category: firstValidCat ? (firstValidCat.slug || firstValidCat.id) : '',
                      categoryName: firstValidCat ? firstValidCat.name : '',
                    });
                    setProductModalOpen(true);
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-xs sm:text-sm rounded-xl transition-all shadow-sm hover:scale-[1.02]"
                >
                  <Plus className="w-4 h-4 text-slate-950" />
                  <span>নতুন পণ্য</span>
                </button>

                {/* Autonomous AI Co-Pilot Button */}
                <button
                  type="button"
                  onClick={() => setAiCopilotOpen(true)}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-[#014D24] to-[#016831] hover:from-emerald-900 hover:to-[#014D24] text-white font-bold text-xs sm:text-sm rounded-xl transition-all shadow-sm hover:scale-[1.02] cursor-pointer border border-emerald-500/30"
                  title="অটোনোমাস এআই কো-পাইলট খুলুন (অটো প্রডাক্ট মেকার ও অ্যাসিস্ট্যান্ট)"
                >
                  <Sparkles className="w-4 h-4 text-[#F59E0B] animate-pulse" />
                  <span>AI কো-পাইলট</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* ===================== TAB 1: OVERVIEW ===================== */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Primary Modern KPI Metrics Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {/* Card 1: Today's Live Sales (MongoDB Aggregation Pipeline) */}
              <div className="bg-white p-5 rounded-3xl border border-[#E8E2D5] shadow-sm space-y-2">
                <div className="flex justify-between items-center text-slate-600 text-xs font-bold">
                  <span>আজকের লাইভ বিক্রয়</span>
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-black text-[#016831]">
                  {loadingStats ? (
                    <div className="h-8 w-28 bg-slate-200 animate-pulse rounded-lg" />
                  ) : (
                    `৳${stats?.todaySales ? stats.todaySales.toLocaleString('bn-BD') : 0}`
                  )}
                </div>
                <div className="text-[11px] text-slate-400">
                  {loadingStats ? (
                    <div className="h-3 w-20 bg-slate-100 animate-pulse rounded mt-1" />
                  ) : (
                    `আজকের অর্ডার: ${stats?.todayOrders || 0} টি`
                  )}
                </div>
              </div>

              {/* Card 2: Active Orders (Pending + Processing + Hold) */}
              <div className="bg-white p-5 rounded-3xl border border-[#E8E2D5] shadow-sm space-y-2">
                <div className="flex justify-between items-center text-slate-600 text-xs font-bold">
                  <span>সক্রিয় অর্ডার সমূহ</span>
                  <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center">
                    <ShoppingBag className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-black text-blue-700">
                  {loadingStats ? (
                    <div className="h-8 w-16 bg-slate-200 animate-pulse rounded-lg" />
                  ) : (
                    `${stats?.activeOrders || 0} টি`
                  )}
                </div>
                <div className="text-[11px] text-slate-400">
                  {loadingStats ? (
                    <div className="h-3 w-28 bg-slate-100 animate-pulse rounded mt-1" />
                  ) : (
                    `পেন্ডিং: ${stats?.pendingOrders || 0} • হোল্ড: ${stats?.holdOrders || 0}`
                  )}
                </div>
              </div>

              {/* Card 3: Total Pending Tasks (Hold orders + Low Stock + Pending) */}
              <div className="bg-white p-5 rounded-3xl border border-[#E8E2D5] shadow-sm space-y-2">
                <div className="flex justify-between items-center text-slate-600 text-xs font-bold">
                  <span>পেন্ডিং টাস্ক ও সতর্কতা</span>
                  <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                    <Clock className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-black text-amber-600">
                  {loadingStats ? (
                    <div className="h-8 w-16 bg-slate-200 animate-pulse rounded-lg" />
                  ) : (
                    `${stats?.pendingTasks || 0} টি`
                  )}
                </div>
                <div className="text-[11px] text-slate-400">
                  {loadingStats ? (
                    <div className="h-3 w-32 bg-slate-100 animate-pulse rounded mt-1" />
                  ) : (
                    'যাচাই, কল অথবা রিস্টক আবশ্যক'
                  )}
                </div>
              </div>

              {/* Card 4: Total Revenue (or Total Stock for Staff) */}
              {isManagerOrAdmin ? (
                <div className="bg-white p-5 rounded-3xl border border-[#E8E2D5] shadow-sm space-y-2">
                  <div className="flex justify-between items-center text-slate-600 text-xs font-bold">
                    <span>সর্বমোট সর্বকালীন বিক্রয়</span>
                    <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center">
                      <DollarSign className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-[#016831]">
                    {loadingStats ? (
                      <div className="h-8 w-28 bg-slate-200 animate-pulse rounded-lg" />
                    ) : (
                      `৳${stats?.totalRevenue ? stats.totalRevenue.toLocaleString('bn-BD') : 0}`
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {loadingStats ? (
                      <div className="h-3 w-24 bg-slate-100 animate-pulse rounded mt-1" />
                    ) : (
                      `মোট ডেলিভার্ড: ${stats?.deliveredOrders || 0} টি`
                    )}
                  </div>
                </div>
              ) : (
                <div className="bg-white p-5 rounded-3xl border border-[#E8E2D5] shadow-sm space-y-2">
                  <div className="flex justify-between items-center text-slate-600 text-xs font-bold">
                    <span>ইনভেন্টরি সামারি</span>
                    <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center">
                      <Package className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-[#016831]">
                    {stats?.totalProducts || products.length} টি
                  </div>
                  <div className="text-[11px] text-red-600 font-bold">
                    লো-স্টক পণ্য: {stats?.lowStockProducts || 0} টি
                  </div>
                </div>
              )}
            </div>

            {/* Visual Analytics Chart (MongoDB Aggregation Pipelines) */}
            {isManagerOrAdmin && statsData && (
              <SalesAnalyticsChart
                salesTrend={statsData.salesTrend || []}
                bestSellingProducts={statsData.bestSellingProducts || []}
                stagnantProducts={statsData.stagnantProducts || []}
                statusDistribution={statsData.statusDistribution || {}}
              />
            )}

            {/* Recent Orders in Overview */}
            <div className="bg-white rounded-3xl p-6 border border-[#E8E2D5] shadow-sm space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-base font-bold text-[#016831] flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#F59E0B]" />
                  <span>সাম্প্রতিক লাইভ অর্ডারসমূহ</span>
                </h3>
                <button
                  onClick={() => setActiveTab('orders')}
                  className="text-xs font-bold text-amber-700 hover:underline"
                >
                  সব অর্ডার দেখুন →
                </button>
              </div>

              {orders.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">এখনো কোনো অর্ডার আসেনি</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#FDFBF7] text-slate-600 font-bold border-b border-[#E8E2D5]">
                      <tr>
                        <th className="py-3 px-4">অর্ডার আইডি</th>
                        <th className="py-3 px-4">গ্রাহক ও মোবাইল</th>
                        <th className="py-3 px-4">অ্যান্টি-ফ্রড রিক্স</th>
                        <th className="py-3 px-4">মোট বিল</th>
                        <th className="py-3 px-4">বর্তমান স্ট্যাটাস</th>
                        <th className="py-3 px-4 text-right">অ্যাকশন</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8E2D5]">
                      {orders.slice(0, 6).map((order) => {
                        const isHighRisk = order.fraudRisk === 'high' || order.orderStatus === 'hold';
                        return (
                          <tr
                            key={order._id || order.orderNumber}
                            className={`transition-colors ${isHighRisk
                                ? 'bg-red-50/80 border-l-4 border-red-500 hover:bg-red-100/50'
                                : 'hover:bg-emerald-50/20'
                              }`}
                          >
                            <td className="py-3 px-4 font-mono font-bold text-[#016831]">
                              #{order.orderNumber}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-bold text-slate-900">{order.customer?.name}</div>
                              <div className="text-slate-400 text-[11px] font-mono">{order.customer?.phone}</div>
                            </td>
                            <td className="py-3 px-4">
                              <CourierFraudBadge
                                fraudRisk={order.fraudRisk}
                                successRate={order.courierHistory?.successRate}
                                cancelledDeliveries={order.courierHistory?.cancelledDeliveries}
                                compact={true}
                              />
                            </td>
                            <td className="py-3 px-4 font-bold text-[#016831]">
                              ৳{order.totalAmount}
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`capitalize font-bold text-[10px] px-2 py-0.5 rounded-full ${order.orderStatus === 'hold'
                                    ? 'bg-red-600 text-white'
                                    : order.orderStatus === 'delivered'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}
                              >
                                {order.orderStatus}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right space-x-1.5">
                              <button
                                onClick={() => setPrintingOrder(order)}
                                className="px-2.5 py-1 bg-amber-500 text-slate-950 rounded-lg text-[11px] font-bold hover:bg-amber-600 shadow-2xs"
                                title="ভাউচার বা কুরিয়ার লেবেল প্রিন্ট করুন"
                              >
                                ভাউচার
                              </button>
                              <button
                                onClick={() => setSelectedOrderDetails(order)}
                                className="px-2.5 py-1 bg-[#016831] text-white rounded-lg text-[11px] font-bold hover:bg-emerald-800"
                              >
                                বিস্তারিত
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ===================== TAB 2: ORDERS MANAGEMENT ===================== */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {/* Orders Sub-navigation Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#016831] text-white shadow-xs cursor-pointer"
                >
                  সক্রিয় অর্ডার সমূহ ({orders.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('incomplete-orders')}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <ShoppingCart className="w-3.5 h-3.5 text-amber-600" />
                  <span>অসম্পূর্ণ / ড্রপ-অফ অর্ডার ম্যানেজমেন্ট</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSyncSteadfastStatus(null)}
                  disabled={syncingCourier}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  title="Steadfast থেকে সব শিপড পার্সেলের লাইভ স্ট্যাটাস আনুন"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-[#016831] ${syncingCourier ? 'animate-spin' : ''}`} />
                  <span>{syncingCourier ? 'সিঙ্ক হচ্ছে...' : 'লাইভ কুরিয়ার স্ট্যাটাস সিঙ্ক'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className="px-3 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-[#E8E2D5] transition-colors flex items-center gap-1.5 cursor-pointer"
                  title="Steadfast API ও Secret Key সেট করুন"
                >
                  <KeyRound className="w-3.5 h-3.5 text-amber-600" />
                  <span>API সেটিংস</span>
                </button>
              </div>
            </div>
            {/* Filter and Search Bar */}
            <div className="bg-white p-4 rounded-2xl border border-[#E8E2D5] shadow-sm flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="অর্ডার আইডি (#SKG-...), গ্রাহকের নাম, মোবাইল বা পণ্য দিয়ে খুঁজুন..."
                    className="w-full pl-9 pr-4 py-2 rounded-xl border border-[#E8E2D5] text-xs outline-none focus:border-[#016831]"
                  />
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {/* Status Filter */}
                  <select
                    value={orderFilter}
                    onChange={(e) => setOrderFilter(e.target.value)}
                    className="py-2 px-3 rounded-xl border border-[#E8E2D5] text-xs bg-white text-slate-900 outline-none cursor-pointer"
                  >
                    <option value="all">সব অর্ডার স্ট্যাটাস</option>
                    <option value="hold">🔴 অ্যান্টি-ফ্রড হোল্ড (Hold)</option>
                    <option value="pending">পেন্ডিং (Pending)</option>
                    <option value="processing">প্রস্তুত হচ্ছে (Processing)</option>
                    <option value="shipped">শিপড (Shipped)</option>
                    <option value="delivered">ডেলিভার্ড (Delivered)</option>
                    <option value="cancelled">বাতিল (Cancelled)</option>
                  </select>

                  {/* Payment Status Filter */}
                  <select
                    value={orderPaymentFilter}
                    onChange={(e) => setOrderPaymentFilter(e.target.value)}
                    className="py-2 px-3 rounded-xl border border-[#E8E2D5] text-xs bg-white text-slate-900 outline-none cursor-pointer"
                  >
                    <option value="all">সব পেমেন্ট</option>
                    <option value="unpaid">ক্যাশ অন ডেলিভারি (বকেয়া)</option>
                    <option value="paid">পরিশোধিত (Paid)</option>
                  </select>

                  {/* Anti-Fraud Risk Filter */}
                  <select
                    value={orderRiskFilter}
                    onChange={(e) => setOrderRiskFilter(e.target.value)}
                    className="py-2 px-3 rounded-xl border border-[#E8E2D5] text-xs bg-white text-slate-900 outline-none cursor-pointer"
                  >
                    <option value="all">সব ফ্রড রিস্ক</option>
                    <option value="high">🔴 উচ্চ ঝুঁকি (High Risk)</option>
                    <option value="medium">🟡 মধ্যম ঝুঁকি (Medium Risk)</option>
                    <option value="low">🟢 নিরাপদ গ্রাহক (Low Risk)</option>
                  </select>

                  {/* Reset Filters if active */}
                  {(orderSearch || orderFilter !== 'all' || orderPaymentFilter !== 'all' || orderRiskFilter !== 'all') && (
                    <button
                      onClick={() => {
                        setOrderSearch('');
                        setOrderFilter('all');
                        setOrderPaymentFilter('all');
                        setOrderRiskFilter('all');
                      }}
                      className="py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                    >
                      রিসেট
                    </button>
                  )}
                </div>
              </div>

              {/* Counter Indicator */}
              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-[#E8E2D5]/50">
                <div className="flex items-center gap-1.5 font-bold">
                  <span>মোট দৃশ্যমান অর্ডার:</span>
                  <span className="text-[#016831] font-black">{filteredOrders.length} টি</span>
                  {orders.length !== filteredOrders.length && (
                    <span className="text-slate-400"> (মোট ডাটাবেজে {orders.length} টি)</span>
                  )}
                </div>
                <div className="text-slate-400">
                  💡 পরামর্শ: পেমেন্ট স্ট্যাটাস পরিবর্তন করতে বিলের নিচে বকেয়া/পরিশোধিত ব্যাজে ক্লিক করুন।
                </div>
              </div>
            </div>

            {/* Orders Table */}
            <div className="bg-white rounded-3xl border border-[#E8E2D5] shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#FDFBF7] text-slate-600 font-bold border-b border-[#E8E2D5]">
                    <tr>
                      <th className="py-3 px-4">অর্ডার ও কুরিয়ার</th>
                      <th className="py-3 px-4">তারিখ ও সময়</th>
                      <th className="py-3 px-4">গ্রাহক ও যোগাযোগ</th>
                      <th className="py-3 px-4">কুরিয়ার হিস্টোরি ও রিস্ক</th>
                      <th className="py-3 px-4">আইটেম ও ঠিকানা</th>
                      <th className="py-3 px-4">মোট বিল ও পেমেন্ট</th>
                      <th className="py-3 px-4">স্ট্যাটাস</th>
                      <th className="py-3 px-4 text-right">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8E2D5]">
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan="8" className="py-12 text-center text-slate-400">
                          <Package className="w-8 h-8 mx-auto mb-2 opacity-40 text-slate-400" />
                          কোনো অর্ডার পাওয়া যায়নি
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map((order) => {
                        const isHighRisk = order.fraudRisk === 'high' || order.orderStatus === 'hold';
                        const cleanPhone = (order.customer?.phone || '').replace(/[^0-9]/g, '');
                        return (
                          <tr
                            key={order._id || order.orderNumber}
                            className={`transition-colors ${isHighRisk
                                ? 'bg-red-50/80 border-l-4 border-red-500 hover:bg-red-100/50'
                                : 'hover:bg-emerald-50/20'
                              }`}
                          >
                            {/* 1. Order ID & Courier */}
                            <td className="py-3 px-4">
                              <div className="font-mono font-bold text-[#016831]">
                                #{order.orderNumber}
                              </div>
                              {order.courierBooking?.isBooked ? (
                                <div className="mt-1 flex flex-wrap items-center gap-1">
                                  <a
                                    href={`https://steadfast.com.bd/t/${order.courierBooking.trackingCode}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 font-mono text-[10px] bg-emerald-100 hover:bg-emerald-200 text-emerald-800 px-1.5 py-0.5 rounded font-bold border border-emerald-200"
                                    title="Steadfast ট্র্যাকিং পেজে দেখুন"
                                  >
                                    <Truck className="w-3 h-3 text-emerald-600" />
                                    <span>{order.courierBooking.trackingCode}</span>
                                  </a>
                                  {order.courierBooking.status && (
                                    <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                                      {order.courierBooking.status}
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleSyncSteadfastStatus(order._id)}
                                    disabled={syncingCourier}
                                    className="p-0.5 text-emerald-700 hover:bg-emerald-100 rounded cursor-pointer"
                                    title="এই পার্সেলের লাইভ Steadfast স্ট্যাটাস আপডেট করুন"
                                  >
                                    <RefreshCw className={`w-3 h-3 ${syncingCourier ? 'animate-spin' : ''}`} />
                                  </button>
                                </div>
                              ) : (
                                <div className="text-[10px] text-slate-400 mt-0.5">
                                  কুরিয়ার বুকিং বাকি
                                </div>
                              )}
                            </td>

                            {/* 2. Date & Time */}
                            <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                              {order.createdAt ? (
                                <>
                                  <div className="font-semibold text-slate-700">
                                    {new Date(order.createdAt).toLocaleDateString('bn-BD', {
                                      day: 'numeric',
                                      month: 'short',
                                      year: 'numeric',
                                    })}
                                  </div>
                                  <div className="text-[10px] text-slate-400">
                                    {new Date(order.createdAt).toLocaleTimeString('bn-BD', {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </div>
                                </>
                              ) : (
                                'আজ'
                              )}
                            </td>

                            {/* 3. Customer & Contact */}
                            <td className="py-3 px-4">
                              <div className="font-bold text-slate-900">{order.customer?.name}</div>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <a
                                  href={`tel:${order.customer?.phone}`}
                                  className="text-amber-700 hover:underline font-mono text-xs"
                                  title="সরাসরি কল দিন"
                                >
                                  {order.customer?.phone}
                                </a>
                                {cleanPhone && (
                                  <a
                                    href={`https://wa.me/88${cleanPhone}?text=${encodeURIComponent(
                                      `সালামু আলাইকুম ${order.customer?.name || ''}, সাতক্ষীরা ঘর থেকে আপনার অর্ডারটি (#${order.orderNumber}) নিশ্চিতকরণের জন্য যোগাযোগ করা হয়েছে।`
                                    )}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1 rounded-md text-emerald-600 hover:bg-emerald-100 transition-colors"
                                    title="WhatsApp-এ মেসেজ পাঠান"
                                  >
                                    <MessageSquare className="w-3.5 h-3.5" />
                                  </a>
                                )}
                              </div>
                            </td>

                            {/* 4. Courier Fraud Badge */}
                            <td className="py-3 px-4">
                              <CourierFraudBadge
                                fraudRisk={order.fraudRisk}
                                successRate={order.courierHistory?.successRate}
                                cancelledDeliveries={order.courierHistory?.cancelledDeliveries}
                                compact={true}
                              />
                            </td>

                            {/* 5. Items & Address */}
                            <td className="py-3 px-4 max-w-xs">
                              <div className="font-semibold text-slate-900 truncate" title={order.items?.map((it) => it.name).join(', ')}>
                                {order.items?.length || 1}টি আইটেম (
                                {order.items?.map((it) => it.name).slice(0, 2).join(', ')}
                                {(order.items?.length || 0) > 2 ? '...' : ''})
                              </div>
                              <div className="text-[11px] text-slate-500 truncate mt-0.5" title={order.customer?.address}>
                                {order.customer?.address}, {order.customer?.city}
                              </div>
                            </td>

                            {/* 6. Total Bill & Payment Status */}
                            <td className="py-3 px-4 whitespace-nowrap">
                              <div className="font-bold text-[#016831] text-sm">
                                ৳{order.totalAmount}
                              </div>
                              <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdatePaymentStatus(
                                      order._id,
                                      order.paymentStatus === 'paid' ? 'unpaid' : 'paid'
                                    )
                                  }
                                  title="পেমেন্ট স্ট্যাটাস পরিবর্তন করতে ক্লিক করুন"
                                  className={`inline-flex items-center gap-1 font-bold text-[10px] px-1.5 py-0.5 rounded cursor-pointer border transition-colors ${order.paymentStatus === 'paid'
                                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300 hover:bg-emerald-200'
                                      : 'bg-amber-100 text-amber-900 border-amber-300 hover:bg-amber-200'
                                    }`}
                                >
                                  {order.paymentStatus === 'paid' ? '✓ পেইড' : '⏳ বকেয়া'}
                                </button>
                                {order.paymentMethod === 'bkash' && (
                                  <span className="font-bold text-[9px] bg-pink-100 text-[#E2136E] px-1.5 py-0.2 rounded border border-pink-200">
                                    bKash
                                  </span>
                                )}
                                {order.paymentMethod === 'nagad' && (
                                  <span className="font-bold text-[9px] bg-orange-100 text-[#C2410C] px-1.5 py-0.2 rounded border border-orange-200">
                                    নগদ
                                  </span>
                                )}
                              </div>
                              {order.paymentDetails?.transactionId && (
                                <div
                                  className="mt-1 font-mono text-[10px] font-bold text-slate-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 flex items-center gap-1 w-fit"
                                  title={`প্রেরক নম্বর: ${order.paymentDetails.senderNumber || order.customer?.phone || ''}`}
                                >
                                  <span className="text-amber-800 font-sans">Trx:</span>
                                  <span className="text-slate-900">{order.paymentDetails.transactionId}</span>
                                </div>
                              )}
                            </td>

                            {/* 7. Order Status Dropdown */}
                            <td className="py-3 px-4">
                              <select
                                value={order.orderStatus}
                                onChange={(e) =>
                                  handleUpdateOrderStatus(order._id, e.target.value)
                                }
                                className={`py-1 px-2 rounded-lg text-xs font-bold border outline-none cursor-pointer ${order.orderStatus === 'hold'
                                    ? 'bg-red-600 text-white border-red-700'
                                    : order.orderStatus === 'pending'
                                      ? 'bg-amber-50 text-amber-800 border-amber-300'
                                      : order.orderStatus === 'processing'
                                        ? 'bg-blue-50 text-blue-800 border-blue-300'
                                        : order.orderStatus === 'shipped'
                                          ? 'bg-purple-50 text-purple-800 border-purple-300'
                                          : order.orderStatus === 'delivered'
                                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                            : 'bg-red-50 text-red-800 border-red-300'
                                  }`}
                              >
                                <option value="hold">🔴 হোল্ড (Hold)</option>
                                <option value="pending">পেন্ডিং (Pending)</option>
                                <option value="processing">প্রস্তুত হচ্ছে (Processing)</option>
                                <option value="shipped">শিপড (Shipped)</option>
                                <option value="delivered">ডেলিভার্ড (Delivered)</option>
                                <option value="cancelled">বাতিল (Cancelled)</option>
                              </select>
                            </td>

                            {/* 8. Actions */}
                            <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                              {!order.courierBooking?.isBooked && (
                                <button
                                  onClick={() => handleBookCourier(order._id)}
                                  disabled={bookingCourierLoading}
                                  className="p-1.5 text-blue-700 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
                                  title="১-ক্লিকে স্টিডফাস্ট কুরিয়ারে বুকিং করুন"
                                >
                                  <Truck className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                onClick={() => setPrintingOrder(order)}
                                className="p-1.5 text-amber-700 hover:bg-amber-100 rounded-lg transition-colors cursor-pointer"
                                title="ভাউচার ও ৪×৬ কুরিয়ার শিপিং লেবেল প্রিন্ট করুন"
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setSelectedOrderDetails(order)}
                                className="p-1.5 text-[#016831] hover:bg-[#FEF3C7] rounded-lg transition-colors cursor-pointer"
                                title="সিকিউরিটি লগ ও বিস্তারিত দেখুন"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteOrder(order._id || order.orderNumber, order.orderNumber, order.orderStatus)}
                                className="p-1.5 text-red-600 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
                                title="অর্ডার ডিলিট করুন (ইনভেন্টরি স্টক স্বয়ংক্রিয়ভাবে ফেরত যাবে)"
                                aria-label={`Delete order ${order.orderNumber}`}
                              >
                                <Trash2 className="w-4 h-4" />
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
          </div>
        )}

        {/* ===================== TAB 2.5: INCOMPLETE ORDERS (ABANDONED CARTS) ===================== */}
        {activeTab === 'incomplete-orders' && (
          <IncompleteOrdersView
            showNotification={showNotification}
            onOrderCreated={(newOrder) => {
              fetchOrders();
              fetchStats();
              setActiveTab('orders');
              if (newOrder) {
                setSelectedOrderDetails(newOrder);
              }
            }}
          />
        )}

        {/* ===================== TAB 3: PRODUCTS & INVENTORY CRUD ===================== */}
        {activeTab === 'products' && (
          <div className="space-y-4">
            {/* Filter and Search Bar */}
            <div className="bg-white p-4 rounded-2xl border border-[#E8E2D5] shadow-sm flex flex-col sm:flex-row justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="পণ্যের নাম দিয়ে খুঁজুন..."
                  className="w-full pl-9 pr-4 py-2 rounded-xl border border-[#E8E2D5] text-xs outline-none focus:border-[#016831]"
                />
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {/* Stock threshold filter */}
                <select
                  value={productStockFilter}
                  onChange={(e) => setProductStockFilter(e.target.value)}
                  className="py-2 px-3 rounded-xl border border-[#E8E2D5] text-xs bg-white text-slate-900 outline-none"
                >
                  <option value="all">সকল স্টক লেভেল</option>
                  <option value="low">⚠️ লো-স্টক (১-৫ টি)</option>
                  <option value="out">⛔ স্টক-আউট (০ টি)</option>
                </select>

                <select
                  value={productCategory}
                  onChange={(e) => setProductCategory(e.target.value)}
                  className="py-2 px-3 rounded-xl border border-[#E8E2D5] text-xs bg-white text-slate-900 outline-none font-medium"
                >
                  <option value="all">সকল ক্যাটাগরি</option>
                  {effectiveCategories.map((cat) => (
                    <option key={cat.slug || cat.id} value={cat.slug || cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Reorder Tip Banner */}
            {isManagerOrAdmin && products.length > 1 && (
              <div className="bg-amber-50/90 border border-amber-200 rounded-2xl px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 text-amber-950">
                  <TrendingUp className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>
                    <strong>সিরিয়াল কন্ট্রোল:</strong> ড্র্যাগ করে, <strong>▲▼</strong> বাটনে ক্লিক করে, <strong>#১ পিন</strong> দিয়ে বা সরাসরি সিরিয়াল নম্বর লিখে পণ্যের অবস্থান পরিবর্তন করুন—সবার #১ পণ্যটি হোমপেজে সবার আগে দেখাবে।
                  </span>
                </div>
                {reorderingProducts && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#016831] bg-white px-2.5 py-1 rounded-lg border border-emerald-200 shrink-0">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>সিরিয়াল সেভ হচ্ছে...</span>
                  </span>
                )}
              </div>
            )}

            {/* Bulk Action Toolbar for Products */}
            {selectedProductIds.length > 0 && isManagerOrAdmin && (
              <div className="bg-[#014D24] text-white p-3.5 px-4 rounded-2xl shadow-lg flex flex-wrap items-center justify-between gap-3 animate-slideDown">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FAB116] animate-pulse" />
                  <span className="font-black text-xs">
                    {selectedProductIds.length}টি পণ্য নির্বাচিত হয়েছে
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Status Toggle */}
                  <button
                    type="button"
                    disabled={bulkActionLoading}
                    onClick={() => handleBulkAction('status', 'active')}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-all shadow-xs active:scale-95 disabled:opacity-50"
                  >
                    সক্রিয় (Active) করুন
                  </button>
                  <button
                    type="button"
                    disabled={bulkActionLoading}
                    onClick={() => handleBulkAction('status', 'draft')}
                    className="px-3 py-1.5 rounded-xl bg-stone-700 hover:bg-stone-600 text-white font-bold text-xs transition-all shadow-xs active:scale-95 disabled:opacity-50"
                  >
                    ড্রাফট (Draft) করুন
                  </button>

                  {/* Stock Quick Update */}
                  {showBulkStockPrompt ? (
                    <div className="flex items-center gap-1.5 bg-white/10 p-1 rounded-xl">
                      <input
                        type="number"
                        min="0"
                        value={bulkStockInput}
                        onChange={(e) => setBulkStockInput(e.target.value)}
                        placeholder="নতুন স্টক সংখ্যা"
                        className="w-24 px-2 py-1 rounded-lg bg-white text-stone-900 text-xs font-bold font-mono outline-none"
                      />
                      <button
                        type="button"
                        disabled={bulkActionLoading || !bulkStockInput}
                        onClick={() => handleBulkAction('stock', bulkStockInput)}
                        className="px-2.5 py-1 rounded-lg bg-[#FAB116] text-stone-950 font-black text-xs hover:bg-amber-400 disabled:opacity-50"
                      >
                        প্রয়োগ
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowBulkStockPrompt(false)}
                        className="text-stone-300 hover:text-white text-xs px-1"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowBulkStockPrompt(true)}
                      className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs transition-all"
                    >
                      স্টক আপডেট
                    </button>
                  )}

                  {/* Category Bulk Change */}
                  {showBulkCatPrompt ? (
                    <div className="flex items-center gap-1.5 bg-white/10 p-1 rounded-xl">
                      <select
                        value={bulkCatInput}
                        onChange={(e) => setBulkCatInput(e.target.value)}
                        className="px-2 py-1 rounded-lg bg-white text-stone-900 text-xs font-bold outline-none"
                      >
                        <option value="">-- ক্যাটাগরি বেছে নিন --</option>
                        {effectiveCategories.map((c) => (
                          <option key={c.slug || c.id} value={c.slug || c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={bulkActionLoading || !bulkCatInput}
                        onClick={() => {
                          const catObj = effectiveCategories.find(
                            (c) => (c.slug || c.id) === bulkCatInput
                          );
                          handleBulkAction('category', {
                            category: bulkCatInput,
                            categoryName: catObj ? catObj.name : bulkCatInput,
                          });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#FAB116] text-stone-950 font-black text-xs hover:bg-amber-400 disabled:opacity-50"
                      >
                        প্রয়োগ
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowBulkCatPrompt(false)}
                        className="text-stone-300 hover:text-white text-xs px-1"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowBulkCatPrompt(true)}
                      className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs transition-all"
                    >
                      ক্যাটাগরি পরিবর্তন
                    </button>
                  )}

                  {/* Bulk Delete */}
                  <button
                    type="button"
                    disabled={bulkActionLoading}
                    onClick={() => {
                      if (
                        confirm(
                          `আপনি কি নিশ্চিত যে নির্বাচিত ${selectedProductIds.length}টি পণ্য মুছে ফেলতে চান?`
                        )
                      ) {
                        handleBulkAction('delete', true);
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-red-600/80 hover:bg-red-600 text-white font-bold text-xs transition-all flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>মুছে ফেলুন</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedProductIds([])}
                    className="text-stone-300 hover:text-white text-xs font-medium ml-2 underline"
                  >
                    নির্বাচন বাতিল
                  </button>
                </div>
              </div>
            )}

            {/* Products Table */}
            <div className="bg-white rounded-3xl border border-[#E8E2D5] shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#FDFBF7] text-slate-600 font-bold border-b border-[#E8E2D5]">
                    <tr>
                      <th className="py-3 px-3 w-10 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            if (allCurrentPageSelected) {
                              const pageIds = paginatedProducts.map((p) => p._id || p.id);
                              setSelectedProductIds((prev) =>
                                prev.filter((id) => !pageIds.includes(id))
                              );
                            } else {
                              const pageIds = paginatedProducts.map((p) => p._id || p.id);
                              setSelectedProductIds((prev) => [
                                ...prev,
                                ...pageIds.filter((id) => !prev.includes(id)),
                              ]);
                            }
                          }}
                          className="text-stone-500 hover:text-[#016831]"
                          title="এই পেজের সব পণ্য নির্বাচন করুন"
                        >
                          {allCurrentPageSelected ? (
                            <CheckSquare className="w-4 h-4 text-[#016831]" />
                          ) : (
                            <Square className="w-4 h-4 text-stone-300" />
                          )}
                        </button>
                      </th>
                      <th className="py-3 px-2 sm:px-3 text-center whitespace-nowrap">সিরিয়াল</th>
                      <th className="py-3 px-3">ছবি</th>
                      <th className="py-3 px-4">পণ্যের নাম, এসকেইউ ও ভ্যারিয়েশন</th>
                      <th className="py-3 px-4">ক্যাটাগরি</th>
                      <th className="py-3 px-4">মূল্য ও লাভ (৳)</th>
                      <th className="py-3 px-4">স্টক মনিটর</th>
                      <th className="py-3 px-4">স্ট্যাটাস</th>
                      <th className="py-3 px-4 text-right">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8E2D5]">
                    {paginatedProducts.map((prod) => {
                      const prodId = prod._id || prod.id;
                      const isSelected = selectedProductIds.includes(prodId);
                      const globalIndex = products.findIndex((p) => (p._id || p.id) === prodId);
                      const displaySerial = globalIndex >= 0 ? globalIndex + 1 : '-';
                      const stockVal = prod.stock !== undefined ? prod.stock : 10;
                      const isLowStock = stockVal > 0 && stockVal <= 5;
                      const isOutOfStock = stockVal <= 0;
                      const isDraft = prod.status === 'draft';
                      const isFirstOverall = globalIndex === 0;
                      const isLastOverall = globalIndex === products.length - 1;

                      return (
                        <tr
                          key={prodId}
                          draggable={isManagerOrAdmin && !reorderingProducts}
                          onDragStart={() => setDraggedProdId(prodId)}
                          onDragOver={(e) => {
                            e.preventDefault();
                            if (draggedProdId && draggedProdId !== prodId) {
                              setDragOverProdId(prodId);
                            }
                          }}
                          onDragLeave={() => {
                            if (dragOverProdId === prodId) setDragOverProdId(null);
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            handleRowDrop(prodId);
                          }}
                          onDragEnd={() => {
                            setDraggedProdId(null);
                            setDragOverProdId(null);
                          }}
                          className={`hover:bg-emerald-50/20 transition-colors ${
                            isSelected ? 'bg-emerald-50/40' : ''
                          } ${draggedProdId === prodId ? 'opacity-40' : ''} ${
                            dragOverProdId === prodId ? 'border-t-2 border-[#016831] bg-emerald-50/60' : ''
                          }`}
                        >
                          <td className="py-3 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => {
                                if (isSelected) {
                                  setSelectedProductIds((prev) =>
                                    prev.filter((id) => id !== prodId)
                                  );
                                } else {
                                  setSelectedProductIds((prev) => [...prev, prodId]);
                                }
                              }}
                              className="text-stone-500 hover:text-[#016831]"
                            >
                              {isSelected ? (
                                <CheckSquare className="w-4 h-4 text-[#016831]" />
                              ) : (
                                <Square className="w-4 h-4 text-stone-300" />
                              )}
                            </button>
                          </td>
                          <td className="py-2.5 px-2 sm:px-3">
                            <div className="flex items-center justify-center gap-1">
                              {isManagerOrAdmin && (
                                <span
                                  className="hidden sm:inline-flex text-stone-300 hover:text-stone-600 cursor-grab active:cursor-grabbing"
                                  title="ড্র্যাগ করে সিরিয়াল পরিবর্তন করুন"
                                >
                                  <GripVertical className="w-3.5 h-3.5" />
                                </span>
                              )}

                              <input
                                type="number"
                                min="1"
                                max={products.length}
                                disabled={!isManagerOrAdmin || reorderingProducts}
                                value={
                                  serialDrafts[prodId] !== undefined
                                    ? serialDrafts[prodId]
                                    : displaySerial
                                }
                                onChange={(e) =>
                                  setSerialDrafts((prev) => ({
                                    ...prev,
                                    [prodId]: e.target.value,
                                  }))
                                }
                                onBlur={() => {
                                  if (serialDrafts[prodId] !== undefined) {
                                    handleJumpToPosition(prodId, serialDrafts[prodId]);
                                  }
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleJumpToPosition(prodId, e.currentTarget.value);
                                    e.currentTarget.blur();
                                  } else if (e.key === 'Escape') {
                                    setSerialDrafts({});
                                    e.currentTarget.blur();
                                  }
                                }}
                                title="সিরিয়াল নম্বর পরিবর্তন করে Enter দিন"
                                className={`w-10 text-center py-1 rounded-lg border font-mono text-[11px] font-black outline-none transition-colors ${
                                  isFirstOverall
                                    ? 'bg-amber-100 border-amber-400 text-amber-900'
                                    : 'bg-[#FDFBF7] border-[#E8E2D5] text-[#016831] focus:border-[#016831]'
                                }`}
                              />

                              {isManagerOrAdmin && (
                                <div className="flex items-center gap-0.5">
                                  <button
                                    type="button"
                                    disabled={isFirstOverall || reorderingProducts}
                                    onClick={() => handleMoveProduct(prodId, 'up')}
                                    title="১ ধাপ আগে নিন"
                                    className="p-1 rounded-md text-stone-600 hover:bg-emerald-100 hover:text-[#016831] disabled:opacity-25 disabled:cursor-not-allowed transition-colors"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isLastOverall || reorderingProducts}
                                    onClick={() => handleMoveProduct(prodId, 'down')}
                                    title="১ ধাপ পরে নিন"
                                    className="p-1 rounded-md text-stone-600 hover:bg-emerald-100 hover:text-[#016831] disabled:opacity-25 disabled:cursor-not-allowed transition-colors"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isFirstOverall || reorderingProducts}
                                    onClick={() => handleMoveProduct(prodId, 'top')}
                                    title="ট্রেন্ডিং হিসেবে সবার আগে (#১) রাখুন"
                                    className={`p-1 rounded-md transition-colors ${
                                      isFirstOverall
                                        ? 'text-amber-500 opacity-60 cursor-default'
                                        : 'text-amber-700 hover:bg-amber-100 cursor-pointer'
                                    }`}
                                  >
                                    <ArrowUpToLine className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isLastOverall || reorderingProducts}
                                    onClick={() => handleMoveProduct(prodId, 'bottom')}
                                    title="সবার শেষে নিন"
                                    className="p-1 rounded-md text-stone-400 hover:bg-stone-100 hover:text-stone-700 disabled:opacity-25 disabled:cursor-not-allowed transition-colors"
                                  >
                                    <ArrowDownToLine className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-[#FEF3C7] border border-[#E8E2D5]">
                              <Image
                                src={prod.image || 'https://images.unsplash.com/photo-1587049352846-4a222e784d38'}
                                alt={prod.name}
                                fill
                                className="object-cover"
                                sizes="48px"
                              />
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-[#016831] text-xs flex items-center gap-1.5">
                              <span>{prod.name}</span>
                              {prod.sku && (
                                <span className="text-[10px] font-mono bg-stone-100 text-stone-600 px-1.5 py-0.2 rounded border border-stone-200">
                                  {prod.sku}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {prod.unit}
                              {prod.weight ? ` • ${prod.weight}` : ''}
                            </div>
                            {prod.hasVariations && prod.variations?.length > 0 && (
                              <div className="mt-1 flex items-center gap-1">
                                <span className="bg-purple-100 text-purple-900 font-bold text-[9px] px-1.5 py-0.5 rounded">
                                  {prod.variations.length} টি ভ্যারিয়েশন ম্যাট্রিক্স
                                </span>
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-amber-900 text-[11px] font-semibold">
                              {prod.categoryName || prod.category}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-[#016831]">৳{prod.price}</div>
                            {prod.originalPrice && (
                              <div className="text-[11px] text-slate-400 line-through">
                                ৳{prod.originalPrice}
                              </div>
                            )}
                            {prod.costPrice && (
                              <div className="text-[10px] text-stone-500 font-mono">
                                ক্রয়: ৳{prod.costPrice} (লাভ: ৳{prod.price - prod.costPrice})
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            {isOutOfStock ? (
                              <span className="px-2.5 py-1 rounded-full font-black text-[11px] bg-red-100 text-red-700 border border-red-300 animate-pulse flex items-center gap-1 w-fit">
                                <XCircle className="w-3.5 h-3.5" />
                                <span>স্টক শেষ (0)</span>
                              </span>
                            ) : isLowStock ? (
                              <span className="px-2.5 py-1 rounded-full font-black text-[11px] bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1 w-fit">
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                                <span>লো-স্টক ({stockVal} টি)</span>
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full font-bold text-[11px] bg-emerald-100 text-emerald-800">
                                {stockVal} টি উপলব্ধ
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                isDraft
                                  ? 'bg-stone-100 text-stone-600 border border-stone-200'
                                  : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              }`}
                            >
                              {isDraft ? 'ড্রাফট (Draft)' : 'সক্রিয় (Active)'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right space-x-1">
                            {isManagerOrAdmin && (
                              <>
                                <button
                                  onClick={() => handleOpenEditProduct(prod)}
                                  className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                                  title="সম্পাদনা করুন"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() =>
                                    handleDeleteProduct(prod._id || prod.id, prod.name)
                                  }
                                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                                  title="মুছে ফেলুন"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* ── Products List Pagination Footer ── */}
              <div className="p-3.5 sm:p-4 bg-[#FDFBF7] border-t border-[#E8E2D5] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3 text-stone-600 font-medium">
                  <span>
                    পৃষ্ঠা <strong>{safeProductPage}</strong> এর মধ্যে <strong>{totalProductPages}</strong>{' '}
                    (মোট <strong>{filteredProducts.length}</strong>টি পণ্য)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-stone-400">প্রতি পৃষ্ঠায়:</span>
                    <select
                      value={productPageSize}
                      onChange={(e) => {
                        setProductPageSize(Number(e.target.value));
                        setProductPage(1);
                      }}
                      className="py-1 px-2 rounded-lg border border-stone-200 bg-white text-xs font-bold outline-none cursor-pointer"
                    >
                      <option value={10}>১০টি</option>
                      <option value={20}>২০টি (ডিফল্ট)</option>
                      <option value={50}>৫০টি</option>
                      <option value={100}>১০০টি</option>
                    </select>
                  </div>
                </div>

                {/* Page Navigation Buttons */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={safeProductPage <= 1}
                    onClick={() => setProductPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                    title="পূর্ববর্তী পৃষ্ঠা"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  {[...Array(totalProductPages)].map((_, i) => {
                    const pageNum = i + 1;
                    const isActive = pageNum === safeProductPage;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setProductPage(pageNum)}
                        className={`w-7 h-7 rounded-lg font-bold text-xs transition-all ${
                          isActive
                            ? 'bg-[#016831] text-white shadow-xs'
                            : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    disabled={safeProductPage >= totalProductPages}
                    onClick={() => setProductPage((p) => Math.min(totalProductPages, p + 1))}
                    className="p-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                    title="পরবর্তী পৃষ্ঠা"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===================== TAB 4: SALES REPORTS (RBAC: Admin & Manager) ===================== */}
        {activeTab === 'reports' && isManagerOrAdmin && (
          <SalesReportView />
        )}

        {/* ===================== TAB 5: CUSTOMER CRM DIRECTORY (RBAC: Admin & Manager) ===================== */}
        {activeTab === 'crm' && isManagerOrAdmin && (
          <CustomerCRMView isManagerOrAdmin={isManagerOrAdmin} />
        )}

        {/* ===================== TAB 6: MARKETING & COUPONS ===================== */}
        {activeTab === 'marketing' && isManagerOrAdmin && (
          <CouponsAndCartView />
        )}

        {/* ===================== TAB 7: LIVE REVIEWS & FEEDBACK ===================== */}
        {activeTab === 'reviews' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-white p-4 sm:p-6 rounded-3xl border border-[#E8E2D5] shadow-sm">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#016831] flex items-center gap-2">
                  <Star className="w-5 h-5 text-[#F59E0B] fill-current" />
                  <span>গ্রাহকদের লাইভ প্রোডাক্ট রিভিউ ও ফিডব্যাক ({adminReviews.length})</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  ওয়েবসাইটে প্রদর্শিত সকল কাস্টমার রিভিউ ও রেটিং মডারেশন (অনুমোদন, বাতিল ও ডিলিট) করুন
                </p>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="পণ্য বা গ্রাহকের নাম..."
                  value={reviewSearch}
                  onChange={(e) => setReviewSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#E8E2D5] bg-[#FDFBF7] outline-none focus:border-[#016831]"
                />
              </div>
            </div>

            {/* Status Filter Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {[
                { id: 'all', label: `সব রিভিউ (${adminReviews.length})` },
                {
                  id: 'pending',
                  label: `অপেক্ষমান (${adminReviews.filter((r) => r.status === 'pending').length})`,
                },
                {
                  id: 'approved',
                  label: `অনুমোদিত (${adminReviews.filter((r) => r.status === 'approved' || r.isApproved).length})`,
                },
                {
                  id: 'rejected',
                  label: `বাতিল/লুকানো (${adminReviews.filter((r) => r.status === 'rejected' || r.status === 'hidden').length})`,
                },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setReviewFilterStatus(tab.id)}
                  type="button"
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    reviewFilterStatus === tab.id
                      ? 'bg-[#016831] text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-[#E8E2D5] hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="bg-white rounded-3xl border border-[#E8E2D5] shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FDFBF7] text-[#016831] border-b border-[#E8E2D5] font-bold">
                    <tr>
                      <th className="p-4">পণ্য</th>
                      <th className="p-4">গ্রাহক</th>
                      <th className="p-4">রেটিং</th>
                      <th className="p-4">মন্তব্য</th>
                      <th className="p-4">স্ট্যাটাস</th>
                      <th className="p-4">তারিখ</th>
                      <th className="p-4 text-center">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8E2D5]">
                    {loadingAdminReviews ? (
                      <tr>
                        <td colSpan="7" className="p-8 text-center text-slate-400">
                          রিভিউ লোড হচ্ছে...
                        </td>
                      </tr>
                    ) : adminReviews.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="p-8 text-center text-slate-400">
                          কোনো রিভিউ পাওয়া যায়নি
                        </td>
                      </tr>
                    ) : (
                      adminReviews
                        .filter((r) => {
                          if (reviewFilterStatus === 'pending') return r.status === 'pending';
                          if (reviewFilterStatus === 'approved') return r.status === 'approved' || r.isApproved;
                          if (reviewFilterStatus === 'rejected') return r.status === 'rejected' || r.status === 'hidden';
                          return true;
                        })
                        .filter((r) =>
                          reviewSearch
                            ? r.productName?.toLowerCase().includes(reviewSearch.toLowerCase()) ||
                              r.userName?.toLowerCase().includes(reviewSearch.toLowerCase()) ||
                              r.comment?.toLowerCase().includes(reviewSearch.toLowerCase())
                            : true
                        )
                        .map((rev) => (
                          <tr key={rev._id} className="hover:bg-emerald-50/20 transition-colors">
                            <td className="p-4">
                              <span className="font-bold text-[#016831]">{rev.productName}</span>
                            </td>
                            <td className="p-4">
                              <div className="font-bold text-slate-900">
                                {rev.userName}
                                {rev.district ? <span className="font-normal text-slate-500"> ({rev.district})</span> : ''}
                              </div>
                              <div className="text-[10px] text-slate-400">{rev.userPhone || 'গেস্ট রিভিউ'}</div>
                              {rev.isVerifiedPurchase && (
                                <span className="inline-block mt-0.5 text-[9px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-1 rounded font-bold">
                                  যাচাইকৃত ক্রেতা
                                </span>
                              )}
                            </td>
                            <td className="p-4">
                              <div className="flex items-center gap-1 text-[#F59E0B]">
                                {[1, 2, 3, 4, 5].map((s) => (
                                  <Star
                                    key={s}
                                    className={`w-3.5 h-3.5 ${s <= rev.rating ? 'fill-current' : 'text-gray-300'}`}
                                  />
                                ))}
                              </div>
                            </td>
                            <td className="p-4 max-w-xs">{rev.comment}</td>
                            <td className="p-4">
                              {rev.status === 'approved' || rev.isApproved ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                  ✓ অনুমোদিত
                                </span>
                              ) : rev.status === 'rejected' || rev.status === 'hidden' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800 border border-red-300">
                                  ✕ বাতিল / লুকানো
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                  ⏳ অপেক্ষমান
                                </span>
                              )}
                            </td>
                            <td className="p-4 text-slate-400">
                              {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString('bn-BD') : ''}
                            </td>
                            <td className="p-4 text-center">
                              {isManagerOrAdmin && (
                                <div className="flex items-center justify-center gap-1">
                                  {rev.status !== 'approved' && !rev.isApproved ? (
                                    <button
                                      onClick={async () => {
                                        try {
                                          const res = await fetch('/api/reviews', {
                                            method: 'PATCH',
                                            headers: { 'Content-Type': 'application/json' },
                                            body: JSON.stringify({ id: rev._id, status: 'approved' }),
                                          });
                                          if (res.ok) {
                                            fetchAdminReviews();
                                          }
                                        } catch (e) {
                                          console.error(e);
                                        }
                                      }}
                                      title="অনুমোদন করুন"
                                      className="px-2 py-1 text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors flex items-center gap-1 shadow-2xs"
                                    >
                                      ✓ অনুমোদন
                                    </button>
                                  ) : (
                                    <button
                                      onClick={async () => {
                                        try {
                                          const res = await fetch('/api/reviews', {
                                            method: 'PATCH',
                                            headers: { 'Content-Type': 'application/json' },
                                            body: JSON.stringify({ id: rev._id, status: 'rejected' }),
                                          });
                                          if (res.ok) {
                                            fetchAdminReviews();
                                          }
                                        } catch (e) {
                                          console.error(e);
                                        }
                                      }}
                                      title="বাতিল / লুকান"
                                      className="px-2 py-1 text-[11px] font-bold bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 rounded-lg transition-colors"
                                    >
                                      লুকান
                                    </button>
                                  )}

                                  <button
                                    onClick={async () => {
                                      if (!confirm('রিভিউটি স্থায়ীভাবে মুছে ফেলতে চান? এটি আর ফিরিয়ে আনা যাবে না।')) return;
                                      await fetch(`/api/reviews?id=${rev._id}`, { method: 'DELETE' });
                                      fetchAdminReviews();
                                    }}
                                    title="মুছুন"
                                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              )}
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

        {/* ===================== TAB 8: CATEGORIES MANAGEMENT ===================== */}
        {activeTab === 'categories' && isManagerOrAdmin && (
          <AdminCategoriesView
            onCategoriesUpdated={(newCats) => {
              if (Array.isArray(newCats)) {
                setCategoriesList(newCats);
              } else {
                fetchCategories();
              }
            }}
          />
        )}

        {/* ===================== TAB 9: FLASH SALE & DHAMAKA OFFERS ===================== */}
        {activeTab === 'flash-sale' && isManagerOrAdmin && (
          <AdminFlashSaleView allProducts={products} />
        )}

        {/* ===================== TAB 10: DYNAMIC THEME & COLOR PICKER ===================== */}
        {activeTab === 'theme' && isManagerOrAdmin && (
          <AdminThemeView showNotification={showNotification} />
        )}

        {/* ===================== TAB 11: WEBSITE & STORE SETTINGS ===================== */}
        {activeTab === 'settings' && isManagerOrAdmin && (
          <AdminSettingsView showNotification={showNotification} />
        )}

        {/* ===================== TAB 11B: STEADFAST COURIER DASHBOARD ===================== */}
        {activeTab === 'courier' && isPrivileged && (
          <AdminSteadfastDashboardView
            orders={orders}
            onBookSingle={handleBookCourier}
            onSyncSingle={(orderId) => handleSyncSteadfastStatus(orderId)}
            onSyncAll={() => handleSyncSteadfastStatus(null)}
            onPrintOrder={(order) => setPrintingOrder(order)}
            onViewOrder={(order) => setSelectedOrderDetails(order)}
            onOpenSettings={() => setActiveTab('settings')}
            onRefreshOrders={() => {
              fetchOrders();
              fetchStats();
            }}
            showNotification={showNotification}
            syncing={syncingCourier}
            bookingLoading={bookingCourierLoading}
          />
        )}

        {/* ===================== TAB 12: BANNERS & HOMEPAGE ===================== */}
        {activeTab === 'banners' && isManagerOrAdmin && (
          <AdminBannersView />
        )}

        {/* ===================== TAB 13: PAGES & POLICIES ===================== */}
        {activeTab === 'pages' && isManagerOrAdmin && (
          <AdminPagesView showNotification={showNotification} />
        )}

        {/* ===================== TAB 14: MEDIA LIBRARY ===================== */}
        {activeTab === 'media' && isManagerOrAdmin && (
          <AdminMediaView showNotification={showNotification} />
        )}

        {/* ===================== PRODUCT CREATE / EDIT MODAL ===================== */}
        {productModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
            <div className="bg-[#FCFAF7] rounded-3xl p-5 sm:p-7 max-w-3xl w-full border border-[#E8E2D5] shadow-2xl my-6 space-y-4 max-h-[92vh] flex flex-col">
              {/* Header */}
              <div className="flex justify-between items-center pb-3 border-b border-[#E8E2D5] flex-shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#016831] text-[#F59E0B] flex items-center justify-center font-bold shadow-xs">
                    <Package className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-black text-[#016831]">
                      {editingProduct ? 'পণ্য ও বিস্তারিত বিবরণ সম্পাদনা' : 'নতুন পণ্য ও বিস্তারিত তথ্য যুক্ত করুন'}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      পণ্যের মূল্য, ছবি, পূর্ণাঙ্গ বিবরণ, স্পেক্স, পুষ্টি ও সুবিধা ডাইনামিক ভাবে নিয়ন্ত্রণ করুন
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="w-8 h-8 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100 flex items-center justify-center transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* 3 Step Tabs */}
              <div className="flex items-center gap-1.5 bg-[#EFE9DF] p-1.5 rounded-2xl flex-shrink-0 overflow-x-auto scrollbar-none">
                <button
                  type="button"
                  onClick={() => setProductModalTab('basic')}
                  className={`flex-1 min-w-[130px] py-2 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${productModalTab === 'basic' ? 'bg-[#016831] text-white shadow-xs' : 'text-[#016831] hover:bg-white/60'
                    }`}
                >
                  <Package className="w-4 h-4 text-[#F59E0B]" />
                  <span>১. মৌলিক তথ্য ও দাম</span>
                </button>

                <button
                  type="button"
                  onClick={() => setProductModalTab('details')}
                  className={`flex-1 min-w-[150px] py-2 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${productModalTab === 'details' ? 'bg-[#016831] text-white shadow-xs' : 'text-[#016831] hover:bg-white/60'
                    }`}
                >
                  <FileText className="w-4 h-4 text-[#F59E0B]" />
                  <span>২. পূর্ণাঙ্গ বিবরণ ও স্পেক্স</span>
                </button>

                <button
                  type="button"
                  onClick={() => setProductModalTab('benefits')}
                  className={`flex-1 min-w-[140px] py-2 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${productModalTab === 'benefits' ? 'bg-[#016831] text-white shadow-xs' : 'text-[#016831] hover:bg-white/60'
                    }`}
                >
                  <Sparkles className="w-4 h-4 text-[#F59E0B]" />
                  <span>৩. উপকারিতা ও পুষ্টি</span>
                </button>
              </div>

              <form onSubmit={handleSaveProduct} className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
                {/* ─── TAB 1: BASIC INFO & PRICING ─── */}
                {productModalTab === 'basic' && (
                  <div className="space-y-4 animate-fadeIn">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-[#016831] mb-1">
                          পণ্যের নাম (বাংলা) <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={productFormData.name}
                          onChange={(e) =>
                            setProductFormData({ ...productFormData, name: e.target.value })
                          }
                          placeholder="যেমন: সুন্দরবনের খাঁটি মধু"
                          className="w-full px-3 py-2 rounded-xl border border-[#E8E2D5] bg-white outline-none focus:border-[#016831]"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-[#016831] mb-1">
                          পণ্যের নাম (ইংরেজি / URL Slug)
                        </label>
                        <input
                          type="text"
                          value={productFormData.nameEn}
                          onChange={(e) =>
                            setProductFormData({ ...productFormData, nameEn: e.target.value })
                          }
                          placeholder="যেমন: Sundarbans Raw Honey"
                          className="w-full px-3 py-2 rounded-xl border border-[#E8E2D5] bg-white outline-none focus:border-[#016831]"
                        />
                      </div>
                    </div>

                    {/* Category Selection & Inline Quick Category Creator */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="block font-bold text-[#016831]">
                          ক্যাটাগরি <span className="text-red-500">*</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setShowInlineAddCat(!showInlineAddCat);
                            setInlineCatError('');
                          }}
                          className="text-[11px] font-bold text-[#016831] hover:text-[#0D3528] bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-lg border border-emerald-200 transition-colors flex items-center gap-1 shadow-2xs"
                        >
                          <FolderPlus className="w-3.5 h-3.5 text-[#016831]" />
                          <span>{showInlineAddCat ? '✕ প্যানেল বন্ধ করুন' : '+ নতুন ক্যাটাগরি তৈরি'}</span>
                        </button>
                      </div>

                      {/* Expandable Inline Quick Category Creation Card */}
                      {showInlineAddCat && (
                        <div className="p-3.5 bg-gradient-to-br from-emerald-50/90 to-amber-50/70 rounded-2xl border-2 border-[#016831]/30 shadow-xs space-y-2.5 animate-fadeIn">
                          <div className="flex items-center justify-between border-b border-emerald-200/60 pb-1.5">
                            <span className="font-black text-[#016831] text-xs flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                              <span>তাত্ক্ষণিক নতুন ক্যাটাগরি তৈরি করুন (হেডার ও হোমপেজে স্বয়ংক্রিয়ভাবে যুক্ত হবে)</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setShowInlineAddCat(false);
                                setInlineCatError('');
                              }}
                              className="text-stone-400 hover:text-stone-700 text-xs font-bold"
                            >
                              ✕
                            </button>
                          </div>

                          {inlineCatError && (
                            <p className="text-[11px] text-red-600 bg-red-50 p-1.5 rounded-lg border border-red-200">
                              ⚠️ {inlineCatError}
                            </p>
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[11px] font-bold text-stone-700 mb-0.5">
                                ক্যাটাগরির নাম (বাংলা) <span className="text-red-500">*</span>
                              </label>
                              <input
                                type="text"
                                value={inlineCatData.name}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setInlineCatData((prev) => ({
                                    ...prev,
                                    name: val,
                                  }));
                                }}
                                placeholder="যেমন: মশলা ও রান্নার উপকরণ"
                                className="w-full px-2.5 py-1.5 rounded-xl border border-stone-300 bg-white text-xs outline-none focus:border-[#016831]"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-bold text-stone-700 mb-0.5">
                                ইংরেজি নাম / Slug
                              </label>
                              <input
                                type="text"
                                value={inlineCatData.nameEn}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  const slug = val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
                                  setInlineCatData((prev) => ({
                                    ...prev,
                                    nameEn: val,
                                    slug: slug,
                                  }));
                                }}
                                placeholder="যেমন: Spices (spices)"
                                className="w-full px-2.5 py-1.5 rounded-xl border border-stone-300 bg-white text-xs outline-none focus:border-[#016831]"
                              />
                            </div>
                          </div>

                          {/* Quick Icon Selector */}
                          <div>
                            <label className="block text-[11px] font-bold text-stone-700 mb-1">
                              প্রতীক / আইকন নির্বাচন করুন:
                            </label>
                            <div className="flex flex-wrap gap-1.5 items-center">
                              {['🌿', '🍯', '🧈', '🌾', '🌶️', '🥭', '🥛', '🍪', '🐟', '📦', '✨', '☕', '🧂'].map((ic) => (
                                <button
                                  key={ic}
                                  type="button"
                                  onClick={() => setInlineCatData((prev) => ({ ...prev, icon: ic }))}
                                  className={`w-7 h-7 rounded-lg text-sm flex items-center justify-center transition-all ${inlineCatData.icon === ic
                                      ? 'bg-[#016831] text-white ring-2 ring-[#016831] scale-110 shadow-xs'
                                      : 'bg-white border border-stone-200 hover:bg-emerald-50'
                                    }`}
                                >
                                  {ic}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="flex justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                setShowInlineAddCat(false);
                                setInlineCatError('');
                              }}
                              className="px-3 py-1 rounded-xl border border-stone-300 text-stone-600 text-xs font-bold hover:bg-stone-50"
                            >
                              বাতিল
                            </button>
                            <button
                              type="button"
                              disabled={savingInlineCat}
                              onClick={handleSaveInlineCategory}
                              className="px-3.5 py-1.5 rounded-xl bg-[#016831] hover:bg-[#0D3528] text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 disabled:opacity-50"
                            >
                              {savingInlineCat ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  <span>সংরক্ষণ হচ্ছে...</span>
                                </>
                              ) : (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>ক্যাটাগরি তৈরি ও সিলেক্ট করুন</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <select
                            required
                            value={productFormData.category}
                            onChange={(e) => {
                              const catVal = e.target.value;
                              const matched = effectiveCategories.find(
                                (c) => (c.slug || c.id) === catVal
                              );
                              setProductFormData({
                                ...productFormData,
                                category: catVal,
                                categoryName: matched ? (matched.name || matched.nameBn || catVal) : catVal,
                              });
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#E8E2D5] bg-white outline-none font-medium"
                          >
                            <option value="">-- ক্যাটাগরি নির্বাচন করুন --</option>
                            {productFormData.category &&
                              !effectiveCategories.some(
                                (c) => (c.slug || c.id) === productFormData.category
                              ) && (
                                <option value={productFormData.category}>
                                  {productFormData.categoryName || productFormData.category} (বর্তমান)
                                </option>
                              )}
                            {effectiveCategories.map((cat) => (
                              <option key={cat.slug || cat.id} value={cat.slug || cat.id}>
                                {cat.name} {cat.nameEn ? `(${cat.nameEn})` : ''}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <input
                            type="text"
                            value={productFormData.unit}
                            onChange={(e) =>
                              setProductFormData({ ...productFormData, unit: e.target.value })
                            }
                            placeholder="পরিমাপ একক (যেমন: ১ কেজি, ৫০০ গ্রাম, ১ পিস)"
                            className="w-full px-3 py-2 rounded-xl border border-[#E8E2D5] bg-white outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block font-bold text-[#016831] mb-1">
                          বিক্রয় মূল্য (৳) <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="number"
                          required
                          value={productFormData.price}
                          onChange={(e) =>
                            setProductFormData({ ...productFormData, price: e.target.value })
                          }
                          placeholder="1250"
                          className="w-full px-3 py-2 rounded-xl border border-[#E8E2D5] bg-white outline-none font-bold"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-[#016831] mb-1">
                          মূল মূল্য (ছাড় থাকলে)
                        </label>
                        <input
                          type="number"
                          value={productFormData.originalPrice}
                          onChange={(e) =>
                            setProductFormData({
                              ...productFormData,
                              originalPrice: e.target.value,
                            })
                          }
                          placeholder="1450"
                          className="w-full px-3 py-2 rounded-xl border border-[#E8E2D5] bg-white outline-none"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-[#016831] mb-1">
                          মোট স্টক সংখ্যা <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="number"
                          required
                          value={productFormData.stock}
                          onChange={(e) =>
                            setProductFormData({ ...productFormData, stock: e.target.value })
                          }
                          placeholder="20"
                          className="w-full px-3 py-2 rounded-xl border border-[#E8E2D5] bg-white outline-none"
                        />
                      </div>
                    </div>

                    {/* SKU, Cost Price, Weight, and Status Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block font-bold text-[#016831]">
                            এসকেইউ (SKU)
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              const prefix = (productFormData.category || 'SKG').slice(0, 3).toUpperCase();
                              const rand = Math.floor(100 + Math.random() * 900);
                              setProductFormData({
                                ...productFormData,
                                sku: `SKG-${prefix}-${rand}`,
                              });
                            }}
                            className="text-[10px] text-amber-700 hover:underline font-bold"
                          >
                            অটো-কোড
                          </button>
                        </div>
                        <input
                          type="text"
                          value={productFormData.sku || ''}
                          onChange={(e) =>
                            setProductFormData({ ...productFormData, sku: e.target.value })
                          }
                          placeholder="যেমন: SKG-HON-001"
                          className="w-full px-3 py-2 rounded-xl border border-[#E8E2D5] bg-white outline-none font-mono text-xs"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-[#016831] mb-1">
                          ক্রয়মূল্য (Cost ৳)
                        </label>
                        <input
                          type="number"
                          value={productFormData.costPrice || ''}
                          onChange={(e) =>
                            setProductFormData({ ...productFormData, costPrice: e.target.value })
                          }
                          placeholder="লাভের হিসাবের জন্য"
                          className="w-full px-3 py-2 rounded-xl border border-[#E8E2D5] bg-white outline-none text-xs"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-[#016831] mb-1">
                          ওজন / ভলিউম (Weight)
                        </label>
                        <input
                          type="text"
                          value={productFormData.weight || ''}
                          onChange={(e) =>
                            setProductFormData({ ...productFormData, weight: e.target.value })
                          }
                          placeholder="যেমন: ১ কেজি / ৫০০ গ্রাম"
                          className="w-full px-3 py-2 rounded-xl border border-[#E8E2D5] bg-white outline-none text-xs"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-[#016831] mb-1">
                          প্রোডাক্ট স্ট্যাটাস
                        </label>
                        <select
                          value={productFormData.status || 'active'}
                          onChange={(e) =>
                            setProductFormData({ ...productFormData, status: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#E8E2D5] bg-white outline-none text-xs font-bold"
                        >
                          <option value="active">সক্রিয় (Active)</option>
                          <option value="draft">ড্রাফট (Draft)</option>
                        </select>
                      </div>
                    </div>

                    {/* Display Serial Priority */}
                    <div className="bg-amber-50/60 border border-amber-200/80 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <label className="block font-bold text-[#016831] text-xs">
                          প্রদর্শনের সিরিয়াল নম্বর (Display Order / Trending Priority)
                        </label>
                        <p className="text-[10px] text-stone-500">
                          ১ দিলে সবার আগে দেখাবে (খালি রাখলে তালিকার শেষে থাকবে)। ইনভেন্টরি টেবিল থেকেও সহজেই উপর-নিচে করা যায়।
                        </p>
                      </div>
                      <input
                        type="number"
                        min="1"
                        value={productFormData.displayOrder || ''}
                        onChange={(e) =>
                          setProductFormData({ ...productFormData, displayOrder: e.target.value })
                        }
                        placeholder="যেমন: 1"
                        className="w-full sm:w-28 px-3 py-2 rounded-xl border border-[#E8E2D5] bg-white outline-none text-xs font-mono font-bold text-center"
                      />
                    </div>

                    {/* SEO & Meta Fields for Product */}
                    <div className="p-3.5 bg-emerald-50/40 rounded-2xl border border-emerald-200/60 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#016831] text-xs flex items-center gap-1.5">
                          <Search className="w-3.5 h-3.5 text-amber-600" />
                          <span>সার্চ ইঞ্জিন ও এসইও তথ্য (Product SEO & Social Meta)</span>
                        </span>
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-mono">
                          Google Search
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-stone-700 mb-1">
                            এসইও টাইটেল (SEO Title)
                          </label>
                          <input
                            type="text"
                            value={productFormData.seoTitle || ''}
                            onChange={(e) =>
                              setProductFormData({ ...productFormData, seoTitle: e.target.value })
                            }
                            placeholder={productFormData.name ? `${productFormData.name} | দাম ৳${productFormData.price || ''}` : 'গুগল সার্চ টাইটেল'}
                            className="w-full px-3 py-1.5 rounded-xl border border-emerald-200 bg-white text-xs text-stone-900 outline-none focus:border-[#016831]"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-stone-700 mb-1">
                            ছবির অল্ট টেক্সট (Image Alt Text)
                          </label>
                          <input
                            type="text"
                            value={productFormData.imageAlt || ''}
                            onChange={(e) =>
                              setProductFormData({ ...productFormData, imageAlt: e.target.value })
                            }
                            placeholder={productFormData.name || 'ছবি বর্ণনা'}
                            className="w-full px-3 py-1.5 rounded-xl border border-emerald-200 bg-white text-xs text-stone-900 outline-none focus:border-[#016831]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-stone-700 mb-1">
                          এসইও মেটা বিবরণ (Meta Description)
                        </label>
                        <textarea
                          rows={2}
                          value={productFormData.seoDescription || ''}
                          onChange={(e) =>
                            setProductFormData({ ...productFormData, seoDescription: e.target.value })
                          }
                          placeholder="গুগল সার্চ ও ফেসবুকে শেয়ারের সময় প্রদর্শিত সংক্ষিপ্ত আকর্ষণীয় বিবরণ..."
                          className="w-full px-3 py-1.5 rounded-xl border border-emerald-200 bg-white text-xs text-stone-900 outline-none focus:border-[#016831] resize-none"
                        />
                      </div>
                    </div>

                    {/* Multi-attribute variation matrix editor */}
                    <ProductVariationEditor
                      hasVariations={productFormData.hasVariations}
                      variations={productFormData.variations}
                      onChange={(variationState) =>
                        setProductFormData({
                          ...productFormData,
                          hasVariations: variationState.hasVariations,
                          variations: variationState.variations,
                        })
                      }
                    />

                    {/* Product Image & Multi-Image Gallery */}
                    <ProductImageGalleryManager
                      primaryImage={productFormData.image}
                      galleryImages={productFormData.images}
                      onChange={({ primaryImage, galleryImages }) =>
                        setProductFormData({
                          ...productFormData,
                          image: primaryImage,
                          images: galleryImages,
                        })
                      }
                    />

                    {/* Short Description */}
                    <div>
                      <label className="block font-bold text-[#016831] mb-1">
                        সংক্ষিপ্ত বিবরণ (কার্ড ও হেডার সামারি)
                      </label>
                      <textarea
                        rows={2}
                        value={productFormData.shortDescription}
                        onChange={(e) =>
                          setProductFormData({
                            ...productFormData,
                            shortDescription: e.target.value,
                          })
                        }
                        placeholder="পণ্যের এক লাইনের আকর্ষণীয় সংক্ষিপ্ত বিবরণ..."
                        className="w-full px-3 py-2 rounded-xl border border-[#E8E2D5] bg-white outline-none"
                      />
                    </div>
                  </div>
                )}

                {/* ─── TAB 2: DETAILED DESCRIPTION & SPECS ─── */}
                {productModalTab === 'details' && (
                  <div className="space-y-4 animate-fadeIn">
                    {/* Full Detailed Description */}
                    <div className="p-4 bg-white rounded-2xl border border-[#E8E2D5] space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="block font-bold text-[#016831] text-xs flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-[#D97706]" />
                          <span>পণ্যের পূর্ণাঙ্গ বিস্তারিত বিবরণ (Full Detailed Description)</span>
                        </label>
                        <span className="text-[11px] text-slate-400">
                          {productFormData.description?.length || 0} অক্ষর
                        </span>
                      </div>
                      <textarea
                        rows={6}
                        value={productFormData.description}
                        onChange={(e) =>
                          setProductFormData({ ...productFormData, description: e.target.value })
                        }
                        placeholder="পণ্যের পূর্ণাঙ্গ বিস্তারিত বিবরণ, গুণগত মান, খাঁটি কাঁচামালের উৎস, পুষ্টিগুণ ও প্রস্তুত প্রণালী লিখুন..."
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-[#FCFAF7] text-xs text-slate-900 leading-relaxed outline-none focus:border-[#016831]"
                      />
                      <p className="text-[11px] text-slate-500">
                        💡 ডিটেইলস পেজের <strong>&apos;পণ্যের বিবরণ&apos;</strong> ট্যাবে এই লেখাটি বিস্তারিতভাবে প্রদর্শিত হবে।
                      </p>
                    </div>

                    {/* Quick Specs Grid */}
                    <div className="p-4 bg-white rounded-2xl border border-[#E8E2D5] space-y-3.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#016831]">
                        <Info className="w-4 h-4 text-[#D97706]" />
                        <span>এক নজরে স্পেসিফিকেশন তথ্য (Quick Specifications)</span>
                      </div>

                      {/* Origin & Harvest Date */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            উৎস স্থল (Origin / সংগ্রহ এলাকা)
                          </label>
                          <input
                            type="text"
                            value={productFormData.origin}
                            onChange={(e) =>
                              setProductFormData({ ...productFormData, origin: e.target.value })
                            }
                            placeholder="যেমন: সাতক্ষীরা, খুলনা বা সংগৃহীত এলাকা"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#FCFAF7] outline-none focus:border-[#016831]"
                          />
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {['সাতক্ষীরা', 'সুন্দরবন', 'খুলনা', 'যশোর', 'বাগেরহাট', 'দেশি নিজস্ব খামার'].map((txt) => (
                              <button
                                key={txt}
                                type="button"
                                onClick={() => setProductFormData({ ...productFormData, origin: txt })}
                                className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 hover:bg-emerald-50 hover:text-[#016831] border border-slate-200 transition-colors"
                              >
                                {txt}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            সংগ্রহ কাল / সিজন (Harvest Date)
                          </label>
                          <input
                            type="text"
                            value={productFormData.harvestDate}
                            onChange={(e) =>
                              setProductFormData({ ...productFormData, harvestDate: e.target.value })
                            }
                            placeholder="যেমন: তাজা নতুন সংগ্রহ বা চলতি মৌসুম"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#FCFAF7] outline-none focus:border-[#016831]"
                          />
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {['তাজা নতুন সংগ্রহ', 'চলতি মৌসুমের উৎপাদন', 'অর্গানিক ফার্ম ফ্রেশ', 'তাজা প্রস্তুতকৃত'].map((txt) => (
                              <button
                                key={txt}
                                type="button"
                                onClick={() => setProductFormData({ ...productFormData, harvestDate: txt })}
                                className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 hover:bg-emerald-50 hover:text-[#016831] border border-slate-200 transition-colors"
                              >
                                {txt}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Packaging & Purity Guarantee */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            প্যাকেজিং ধরন (Packaging)
                          </label>
                          <input
                            type="text"
                            value={productFormData.packaging}
                            onChange={(e) =>
                              setProductFormData({ ...productFormData, packaging: e.target.value })
                            }
                            placeholder="যেমন: বায়ুরোধী ফুড-গ্রেড প্যাকেট, জার বা বোতল"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#FCFAF7] outline-none focus:border-[#016831]"
                          />
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {['বায়ুরোধী ফুড-গ্রেড প্যাকেট', 'ফুড-গ্রেড এয়ারটাইট জার', 'কাঁচের প্রিমিয়াম বোতল', 'এয়ারটাইট কন্টেইনার', 'ইকো-ফ্রেন্ডলি বক্স'].map((txt) => (
                              <button
                                key={txt}
                                type="button"
                                onClick={() => setProductFormData({ ...productFormData, packaging: txt })}
                                className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 hover:bg-emerald-50 hover:text-[#016831] border border-slate-200 transition-colors"
                              >
                                {txt}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            মান ও বিশুদ্ধতা নিশ্চয়তা (Purity Guarantee)
                          </label>
                          <input
                            type="text"
                            value={productFormData.purityGuarantee}
                            onChange={(e) =>
                              setProductFormData({ ...productFormData, purityGuarantee: e.target.value })
                            }
                            placeholder="যেমন: ১০০% প্রাকৃতিক, অর্গানিক বা বিশুদ্ধতার নিশ্চয়তা"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#FCFAF7] outline-none focus:border-[#016831]"
                          />
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {['১০০% প্রাকৃতিক ও খাঁটি', 'বিএসটিআই মানসম্মত', 'শূন্য ভেজাল গ্যারান্টি', 'অর্গানিক ও প্রিজারভেটিভমুক্ত'].map((txt) => (
                              <button
                                key={txt}
                                type="button"
                                onClick={() => setProductFormData({ ...productFormData, purityGuarantee: txt })}
                                className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 hover:bg-emerald-50 hover:text-[#016831] border border-slate-200 transition-colors"
                              >
                                {txt}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Lab Test Certificate File / URL */}
                      <div className="pt-2 border-t border-slate-100">
                        <label className="block font-bold text-slate-700 mb-1 flex items-center justify-between">
                          <span>🔬 ল্যাব টেস্ট সার্টিফিকেট লিংক / ফাইল (Lab Certificate)</span>
                          <span className="text-[10px] text-stone-500 font-normal">ঐচ্ছিক</span>
                        </label>
                        <input
                          type="text"
                          value={productFormData.labCertificate || ''}
                          onChange={(e) =>
                            setProductFormData({ ...productFormData, labCertificate: e.target.value })
                          }
                          placeholder="যেমন: /uploads/lab-test-honey.pdf বা ছবির লিংক"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#FCFAF7] outline-none focus:border-[#016831] text-xs"
                        />
                        <p className="text-[10px] text-stone-500 mt-1">
                          💡 সার্টিফিকেট ফাইল বা লিংক থাকলে ওয়েবসাইটে 'ল্যাব টেস্ট সার্টিফাইড' ব্যাজ প্রদর্শিত হবে এবং গ্রাহক সার্টিফিকেটটি দেখতে পাবেন। খালি রাখলে ব্যাজটি প্রদর্শিত হবে না।
                        </p>
                      </div>

                      {/* Payment Terms & Delivery Timeline */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            পেমেন্ট সুবিধা (Payment Terms)
                          </label>
                          <input
                            type="text"
                            value={productFormData.paymentTerms}
                            onChange={(e) =>
                              setProductFormData({ ...productFormData, paymentTerms: e.target.value })
                            }
                            placeholder="যেমন: ক্যাশ অন ডেলিভারি (পণ্য দেখে মূল্য পরিশোধ)"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#FCFAF7] outline-none focus:border-[#016831]"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            ডেলিভারি সময়সীমা (Delivery Timeline)
                          </label>
                          <input
                            type="text"
                            value={productFormData.deliveryTimeline}
                            onChange={(e) =>
                              setProductFormData({ ...productFormData, deliveryTimeline: e.target.value })
                            }
                            placeholder="যেমন: ঢাকা সিটির ভেতর ২৪-৪৮ ঘণ্টা, সারাদেশে ২-৩ কার্যদিবস"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#FCFAF7] outline-none focus:border-[#016831]"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Storage Advice */}
                    <div className="p-4 bg-white rounded-2xl border border-[#E8E2D5] space-y-2">
                      <label className="block font-bold text-[#016831] text-xs">
                        সংরক্ষণ পদ্ধতি ও পরামর্শ (Storage Tips)
                      </label>
                      <textarea
                        rows={2}
                        value={productFormData.storageTips}
                        onChange={(e) =>
                          setProductFormData({ ...productFormData, storageTips: e.target.value })
                        }
                        placeholder="যেমন: আর্দ্রতামুক্ত ও শীতল স্থানে স্বাভাবিক তাপমাত্রায় বায়ুরোধী পাত্রে সংরক্ষণ করুন..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#FCFAF7] outline-none focus:border-[#016831]"
                      />
                    </div>
                  </div>
                )}

                {/* ─── TAB 3: BENEFITS & NUTRITION ─── */}
                {productModalTab === 'benefits' && (
                  <div className="space-y-4 animate-fadeIn">
                    {/* Benefits Section */}
                    <div className="p-4 bg-white rounded-2xl border border-[#E8E2D5] space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="block font-bold text-[#016831] text-xs flex items-center gap-1.5">
                          <CheckCircle className="w-4 h-4 text-[#016831]" />
                          <span>মূল স্বাস্থ্য উপকারিতা ও গুণাগুণ ({productFormData.benefits?.length || 0} টি)</span>
                        </label>
                      </div>

                      {/* Add Benefit Input Bar */}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newBenefitInput}
                          onChange={(e) => setNewBenefitInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddBenefit();
                            }
                          }}
                          placeholder="নতুন উপকারিতা লিখুন (যেমন: রোগ প্রতিরোধ ক্ষমতা বাড়ায়)"
                          className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-[#FCFAF7] outline-none focus:border-[#016831]"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddBenefit()}
                          className="px-4 py-2 bg-[#016831] text-white rounded-xl font-bold hover:bg-[#0D3528] transition-colors"
                        >
                          + যোগ করুন
                        </button>
                      </div>

                      {/* Quick Suggestions */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[10px] text-slate-500 font-semibold flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-amber-500" /> দ্রুত যোগ করুন:
                        </span>
                        {[
                          '১০০% খাঁটি ও নির্ভেজাল',
                          'রোগ প্রতিরোধ ক্ষমতা বাড়ায়',
                          'প্রাকৃতিক শক্তি ও পুষ্টি জোগায়',
                          'কোনো ক্ষতিকর প্রিজারভেটিভ নেই',
                          'পারিবারিক সুস্বাস্থ্যের জন্য নিরাপদ',
                          'ঐতিহ্যবাহী সেরা স্বাদের নিশ্চয়তা',
                        ].map((txt) => (
                          <button
                            key={txt}
                            type="button"
                            onClick={() => handleAddBenefit(txt)}
                            className="text-[10px] px-2 py-0.5 rounded-lg bg-emerald-50 text-[#016831] hover:bg-emerald-100 border border-emerald-200 transition-colors"
                          >
                            + {txt}
                          </button>
                        ))}
                      </div>

                      {/* Benefits Badges */}
                      {productFormData.benefits && productFormData.benefits.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                          {productFormData.benefits.map((b, idx) => (
                            <div
                              key={idx}
                              className="p-2.5 rounded-xl bg-[#F0FDF4] border border-[#DCFCE7] flex items-center justify-between gap-2"
                            >
                              <span className="text-xs text-[#014D24] font-medium leading-snug">
                                ✓ {b}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveBenefit(idx)}
                                className="text-red-500 hover:text-red-700 p-0.5 rounded hover:bg-red-50 flex-shrink-0"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-400 italic">
                          এখনো কোনো নির্দিষ্ট উপকারিতা যুক্ত করা হয়নি। খালি রাখলে ডিফল্ট প্রাকৃতিক গুণাগুণের নোট দেখাবে।
                        </p>
                      )}
                    </div>

                    {/* Nutrition Facts Section */}
                    <div className="p-4 bg-white rounded-2xl border border-[#E8E2D5] space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="block font-bold text-[#016831] text-xs flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-amber-500" />
                          <span>পুষ্টি উপাদান চার্ট (Nutrition Facts)</span>
                        </label>
                        <button
                          type="button"
                          onClick={handleLoadSampleNutrition}
                          className="text-[11px] text-[#B45309] hover:underline font-bold"
                        >
                          + নমুনা পুষ্টি তালিকা লোড করুন
                        </button>
                      </div>

                      {/* Add Nutrition Row */}
                      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                        <input
                          type="text"
                          value={newNutritionKey}
                          onChange={(e) => setNewNutritionKey(e.target.value)}
                          placeholder="পুষ্টির নাম (যেমন: ক্যালরি / শক্তি)"
                          className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 bg-[#FCFAF7] outline-none focus:border-[#016831]"
                        />
                        <input
                          type="text"
                          value={newNutritionValue}
                          onChange={(e) => setNewNutritionValue(e.target.value)}
                          placeholder="পরিমাণ (যেমন: ৩২০ kcal)"
                          className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 bg-[#FCFAF7] outline-none focus:border-[#016831]"
                        />
                        <button
                          type="button"
                          onClick={handleAddNutrition}
                          className="sm:col-span-1 px-3 py-2 bg-[#016831] text-white rounded-xl font-bold hover:bg-[#0D3528] transition-colors"
                        >
                          + যুক্ত করুন
                        </button>
                      </div>

                      {/* Added Nutrition Items */}
                      {productFormData.nutritionalInfo && Object.keys(productFormData.nutritionalInfo).length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
                          {Object.entries(productFormData.nutritionalInfo).map(([k, v]) => (
                            <div
                              key={k}
                              className="p-2 rounded-xl bg-[#FAF8F5] border border-[#E8E2D5] flex items-center justify-between gap-1.5"
                            >
                              <div className="min-w-0">
                                <span className="block text-[10px] text-stone-500 truncate">{k}</span>
                                <span className="block text-xs font-bold text-[#016831] truncate">{v}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveNutrition(k)}
                                className="text-red-400 hover:text-red-700 p-0.5"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-400 italic">
                          কোনো পুষ্টি উপাদান দেওয়া না থাকলে ডিটেইলস পেজে এই সেকশনটি লুকানো থাকবে।
                        </p>
                      )}
                    </div>

                    {/* Special Care Features Section */}
                    <div className="p-4 bg-white rounded-2xl border border-[#E8E2D5] space-y-3">
                      <label className="block font-bold text-[#016831] text-xs flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-[#F59E0B]" />
                        <span>সাতক্ষীরা ঘর স্পেশাল কেয়ার পয়েন্ট (সাইডবার বুলেট পয়েন্ট)</span>
                      </label>

                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newFeatureInput}
                          onChange={(e) => setNewFeatureInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddFeature();
                            }
                          }}
                          placeholder="যেমন: শতভাগ নিজস্ব তত্ত্বাবধানে সংগৃহীত বা কোনো ক্ষতিকর রাসায়নিক নেই"
                          className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-[#FCFAF7] outline-none focus:border-[#016831]"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddFeature()}
                          className="px-4 py-2 bg-[#016831] text-white rounded-xl font-bold hover:bg-[#0D3528] transition-colors"
                        >
                          + যোগ করুন
                        </button>
                      </div>

                      {productFormData.specialFeatures && productFormData.specialFeatures.length > 0 ? (
                        <div className="space-y-1.5 pt-1">
                          {productFormData.specialFeatures.map((f, idx) => (
                            <div
                              key={idx}
                              className="p-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                            >
                              <span className="text-xs text-slate-800">
                                ✓ {f}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveFeature(idx)}
                                className="text-red-500 hover:text-red-700 p-0.5"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-400 italic">
                          খালি রাখলে গ্রাহক সাইট থেকে সাধারণ ৩টি বিশ্বস্ত কেয়ার পয়েন্ট দেখতে পাবেন।
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Footer Buttons */}
                <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-2 pt-3 border-t border-[#E8E2D5] flex-shrink-0">
                  <div className="text-[11px] text-slate-500">
                    {productModalTab === 'basic' && 'পরবর্তী ধাপে স্পেক্স ও পুষ্টি তথ্য যুক্ত করতে উপরে ট্যাবে ক্লিক করুন →'}
                    {productModalTab === 'details' && '← আগের ধাপ: বেসিক তথ্য | পরবর্তী ধাপ: উপকারিতা ও পুষ্টি →'}
                    {productModalTab === 'benefits' && 'সব তথ্য পূরণ সম্পন্ন হলে সংরক্ষণ বাটনে ক্লিক করুন!'}
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setProductModalOpen(false)}
                      className="px-4 py-2 rounded-xl border border-[#E8E2D5] text-slate-600 font-bold hover:bg-slate-100 transition-colors"
                    >
                      বাতিল
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black rounded-xl transition-all shadow-md hover:scale-[1.02]"
                    >
                      {editingProduct ? 'আপডেট সংরক্ষণ করুন' : 'পণ্য যোগ করুন'}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ===================== ORDER DETAIL & SECURITY MODAL ===================== */}
        {selectedOrderDetails && (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-hidden animate-fadeIn"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedOrderDetails(null);
            }}
          >
            <div
              className="bg-white rounded-3xl max-w-4xl lg:max-w-5xl w-full max-h-[92vh] flex flex-col border border-[#E8E2D5] shadow-2xl overflow-hidden animate-scaleUp"
              onClick={(e) => e.stopPropagation()}
            >
              {/* ── Sticky Header ── */}
              <div className="sticky top-0 bg-white/95 backdrop-blur-md px-5 sm:px-7 py-4 border-b border-[#E8E2D5] flex items-center justify-between gap-4 z-20 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-[#016831]/10 text-[#016831] flex items-center justify-center shrink-0 font-black text-base shadow-2xs">
                    📦
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base sm:text-lg font-black text-[#016831]">
                        অর্ডার #{selectedOrderDetails.orderNumber}
                      </h3>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                        {selectedOrderDetails.customer?.name || 'গ্রাহক'}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 block truncate">
                      অর্ডারের সময়: {selectedOrderDetails.createdAt ? new Date(selectedOrderDetails.createdAt).toLocaleString('bn-BD') : 'আজ'}
                    </span>
                  </div>
                </div>

                {/* Top Close Button */}
                <button
                  type="button"
                  onClick={() => setSelectedOrderDetails(null)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 font-bold text-xs transition-colors cursor-pointer shrink-0 shadow-2xs"
                  aria-label="বন্ধ করুন"
                  title="বন্ধ করুন (Esc)"
                >
                  <X className="w-4 h-4" />
                  <span className="hidden sm:inline">বন্ধ করুন (Esc)</span>
                </button>
              </div>

              {/* ── Scrollable Body with 2-Column Responsive Layout ── */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-7 space-y-5">
                {/* Anti-Fraud Hold Action Notice */}
                {selectedOrderDetails.orderStatus === 'hold' && (
                  <div className="bg-red-50 border border-red-300 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs shadow-xs">
                    <div className="text-red-900 font-bold flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                      <span>অ্যান্টি-ফ্রড সতর্কতা: গ্রাহককে কল দিয়ে ঠিকানা ও তথ্য যাচাই করে নিশ্চিত হোন।</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleUpdateOrderStatus(selectedOrderDetails._id, 'processing')}
                      className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl shadow-xs whitespace-nowrap cursor-pointer transition-colors"
                    >
                      ✓ যাচাই সম্পন্ন (Approve)
                    </button>
                  </div>
                )}

                {/* 2-Column Grid for Tablet/Desktop */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {/* Left Column (Col 7): Security, Customer, Courier */}
                  <div className="lg:col-span-7 space-y-4">
                    {/* Customer Security & Anti-Fraud Card */}
                    <CustomerSecurityCard
                      securityInfo={selectedOrderDetails.securityInfo}
                      courierHistory={selectedOrderDetails.courierHistory}
                      fraudRisk={selectedOrderDetails.fraudRisk}
                      fraudReason={selectedOrderDetails.fraudReason}
                    />

                    {/* Customer Info Box */}
                    <div className="bg-[#FDFBF7] p-4 sm:p-5 rounded-2xl text-xs space-y-3 border border-[#E8E2D5] shadow-xs">
                      <div className="flex justify-between items-center pb-2 border-b border-[#E8E2D5]/70">
                        <span className="font-bold text-sm text-[#016831] flex items-center gap-1.5">
                          <User className="w-4 h-4 text-amber-600" />
                          <span>গ্রাহকের ঠিকানা ও যোগাযোগ</span>
                        </span>
                        <div className="flex items-center gap-2">
                          <a
                            href={`tel:${selectedOrderDetails.customer?.phone}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs transition-colors shadow-2xs"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>কল দিন</span>
                          </a>
                          {selectedOrderDetails.customer?.phone && (
                            <a
                              href={`https://wa.me/88${String(selectedOrderDetails.customer.phone).replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                                `সালামু আলাইকুম ${selectedOrderDetails.customer.name || ''}, সাতক্ষীরা ঘর থেকে আপনার #${selectedOrderDetails.orderNumber} অর্ডারটি নিশ্চিতকরণের জন্য যোগাযোগ করা হয়েছে।`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors shadow-2xs"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>WhatsApp</span>
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1.5 text-slate-800 text-xs">
                        <div><strong>নাম:</strong> {selectedOrderDetails.customer?.name}</div>
                        <div><strong>মোবাইল:</strong> <span className="font-mono text-amber-900 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">{selectedOrderDetails.customer?.phone}</span></div>
                        <div><strong>ডেলিভারি ঠিকানা:</strong> {selectedOrderDetails.customer?.address}, {selectedOrderDetails.customer?.city}</div>
                        {selectedOrderDetails.customer?.notes && (
                          <div className="bg-amber-50/80 p-2.5 rounded-xl border border-amber-200 text-amber-950 mt-1">
                            <strong>গ্রাহকের বিশেষ নোট:</strong> {selectedOrderDetails.customer.notes}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Courier Booking Status */}
                    <div className="bg-[#FAF9F5] border border-[#E8E2D5] rounded-2xl p-4 text-xs space-y-3 shadow-xs">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-xs sm:text-sm text-[#016831] flex items-center gap-1.5">
                          <Truck className="w-4 h-4 text-amber-600" />
                          <span>কুরিয়ার পার্সেল বুকিং (Steadfast / Pathao)</span>
                        </span>
                        {selectedOrderDetails.courierBooking?.isBooked ? (
                          <span className="bg-emerald-100 text-emerald-800 font-bold px-2.5 py-1 rounded-lg text-[11px] border border-emerald-300">
                            বুকিং সম্পন্ন (In-Transit)
                          </span>
                        ) : (
                          <span className="bg-slate-200 text-slate-700 font-bold px-2.5 py-1 rounded-lg text-[11px]">
                            বুকিং পেন্ডিং
                          </span>
                        )}
                      </div>

                      {selectedOrderDetails.courierBooking?.isBooked ? (
                        <div className="font-mono text-[11px] bg-white p-3 rounded-xl border border-[#E8E2D5] space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>কুরিয়ার: <strong>{selectedOrderDetails.courierBooking.courierName}</strong></div>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px] uppercase">
                              {selectedOrderDetails.courierBooking.status || 'in_review'}
                            </span>
                          </div>
                          <div>ট্র্যাকিং কোড: <strong className="text-amber-700 font-black">{selectedOrderDetails.courierBooking.trackingCode}</strong></div>
                          <div>কনসাইনমেন্ট নং: <strong>{selectedOrderDetails.courierBooking.consignmentId}</strong></div>
                          <div className="pt-1 flex flex-wrap items-center gap-2 font-sans">
                            <button
                              type="button"
                              onClick={() => handleSyncSteadfastStatus(selectedOrderDetails._id)}
                              disabled={syncingCourier}
                              className="px-3 py-1.5 rounded-lg bg-[#016831] hover:bg-[#014D24] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <RefreshCw className={`w-3 h-3 ${syncingCourier ? 'animate-spin' : ''}`} />
                              <span>লাইভ স্ট্যাটাস রিফ্রেশ</span>
                            </button>
                            <a
                              href={`https://steadfast.com.bd/t/${selectedOrderDetails.courierBooking.trackingCode}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-[11px] font-bold flex items-center gap-1"
                            >
                              <span>Steadfast ট্র্যাকিং লিংক</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        </div>
                      ) : (
                        <button
                          disabled={bookingCourierLoading}
                          onClick={() => handleBookCourier(selectedOrderDetails._id)}
                          className="w-full py-2.5 bg-[#016831] hover:bg-emerald-900 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                        >
                          <Truck className="w-4 h-4 text-[#F59E0B]" />
                          <span>
                            {bookingCourierLoading
                              ? 'বুকিং তৈরি হচ্ছে...'
                              : '১-ক্লিকে স্টিডফাস্ট কুরিয়ারে পার্সেল বুক করুন'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Right Column (Col 5): Status, Payment, Items, Total */}
                  <div className="lg:col-span-5 space-y-4">
                    {/* Status & Payment Controls */}
                    <div className="p-4 bg-slate-50/90 rounded-2xl border border-[#E8E2D5] space-y-3 shadow-xs">
                      <div className="text-xs font-black text-[#016831] flex items-center gap-1.5">
                        <Settings className="w-4 h-4" />
                        <span>অর্ডার ও পেমেন্ট স্ট্যাটাস পরিবর্তন</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 block mb-1">অর্ডার স্ট্যাটাস:</label>
                          <select
                            value={selectedOrderDetails.orderStatus}
                            onChange={(e) => handleUpdateOrderStatus(selectedOrderDetails._id, e.target.value)}
                            className="w-full py-2 px-3 rounded-xl border border-[#E8E2D5] bg-white text-xs font-bold outline-none cursor-pointer focus:ring-2 focus:ring-[#016831]/20 shadow-2xs"
                          >
                            <option value="hold">🔴 হোল্ড (Hold)</option>
                            <option value="pending">⏳ পেন্ডিং (Pending)</option>
                            <option value="processing">📦 প্রস্তুত হচ্ছে (Processing)</option>
                            <option value="shipped">🚚 শিপড (Shipped)</option>
                            <option value="delivered">✓ ডেলিভার্ড (Delivered)</option>
                            <option value="cancelled">✕ বাতিল (Cancelled)</option>
                          </select>
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-slate-600 block mb-1">পেমেন্ট অবস্থা:</label>
                          <select
                            value={selectedOrderDetails.paymentStatus || 'unpaid'}
                            onChange={(e) => handleUpdatePaymentStatus(selectedOrderDetails._id, e.target.value)}
                            className="w-full py-2 px-3 rounded-xl border border-[#E8E2D5] bg-white text-xs font-bold outline-none cursor-pointer focus:ring-2 focus:ring-[#016831]/20 shadow-2xs"
                          >
                            <option value="unpaid">ক্যাশ অন ডেলিভারি (বকেয়া - Unpaid)</option>
                            <option value="paid">পরিশোধিত (Paid)</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Payment Details Box */}
                    <div className="bg-[#FAF8F5] p-4 rounded-2xl border border-[#E8E2D5] space-y-2.5 shadow-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <DollarSign className="w-4 h-4 text-[#016831]" />
                          <span className="font-bold text-xs text-slate-900">পেমেন্ট বিবরণ</span>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${selectedOrderDetails.paymentStatus === 'paid'
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              : 'bg-amber-100 text-amber-800 border-amber-300'
                            }`}
                        >
                          {selectedOrderDetails.paymentStatus === 'paid' ? '✓ PAID' : '⏳ UNPAID'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500">পেমেন্ট মাধ্যম:</span>
                        <div>
                          {selectedOrderDetails.paymentMethod === 'bkash' ? (
                            <span className="px-2 py-0.5 rounded bg-pink-50 text-[#E2136E] border border-pink-200 font-bold text-xs">
                              bKash
                            </span>
                          ) : selectedOrderDetails.paymentMethod === 'nagad' ? (
                            <span className="px-2 py-0.5 rounded bg-orange-50 text-[#C2410C] border border-orange-200 font-bold text-xs">
                              Nagad
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200 font-bold text-xs">
                              Cash on Delivery
                            </span>
                          )}
                        </div>
                      </div>

                      {/* TrxID if present */}
                      {(selectedOrderDetails.paymentMethod === 'bkash' ||
                        selectedOrderDetails.paymentMethod === 'nagad' ||
                        selectedOrderDetails.paymentDetails?.transactionId) && (
                          <div className="mt-2 p-2.5 bg-white rounded-xl border border-amber-200 space-y-1.5 text-xs shadow-2xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-slate-500 text-[11px]">TrxID:</span>
                              <span className="font-mono font-black text-amber-950 bg-amber-50 px-2 py-0.5 rounded border border-amber-300 text-xs">
                                {selectedOrderDetails.paymentDetails?.transactionId || 'দেয়া হয়নি'}
                              </span>
                              {selectedOrderDetails.paymentDetails?.transactionId && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (typeof navigator !== 'undefined' && navigator.clipboard) {
                                      navigator.clipboard.writeText(selectedOrderDetails.paymentDetails.transactionId);
                                      setCopiedTrx(true);
                                      setTimeout(() => setCopiedTrx(false), 2000);
                                    }
                                  }}
                                  className="px-2 py-0.5 rounded bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-[10px] cursor-pointer"
                                >
                                  {copiedTrx ? 'কপি হয়েছে' : 'কপি'}
                                </button>
                              )}
                            </div>
                            {selectedOrderDetails.paymentDetails?.senderNumber && (
                              <div className="text-[11px] text-slate-600">
                                প্রেরক: <strong className="font-mono">{selectedOrderDetails.paymentDetails.senderNumber}</strong>
                              </div>
                            )}
                          </div>
                        )}
                    </div>

                    {/* Ordered Items */}
                    <div className="bg-white p-4 rounded-2xl border border-[#E8E2D5] space-y-2.5 shadow-xs">
                      <div className="flex items-center justify-between pb-1.5 border-b border-[#E8E2D5]">
                        <h4 className="text-xs font-bold text-[#016831] flex items-center gap-1.5">
                          <Package className="w-3.5 h-3.5 text-amber-600" />
                          <span>অর্ডারকৃত পণ্যসমূহ ({selectedOrderDetails.items?.length || 0} টি)</span>
                        </h4>
                      </div>

                      <div className="divide-y divide-[#E8E2D5]/70 max-h-48 overflow-y-auto pr-1">
                        {selectedOrderDetails.items?.map((it, idx) => (
                          <div key={idx} className="py-2 flex justify-between items-center text-xs gap-2">
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 truncate">{it.name}</div>
                              <div className="text-[11px] text-slate-500 font-mono">
                                ৳{it.price} × {it.quantity} {it.unit}
                              </div>
                            </div>
                            <div className="font-black text-[#016831] shrink-0 font-mono">
                              ৳{it.price * it.quantity}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="pt-2 border-t border-[#E8E2D5] flex justify-between items-center text-sm font-black text-[#016831]">
                        <span>সর্বমোট বিল:</span>
                        <span className="text-base font-black font-mono">৳{selectedOrderDetails.totalAmount}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* ── Sticky Footer with Close Button & Actions ── */}
              <div className="sticky bottom-0 bg-[#FAF9F5] px-5 sm:px-7 py-3.5 border-t border-[#E8E2D5] flex flex-wrap items-center justify-between gap-3 z-20 rounded-b-3xl shrink-0">
                {/* Prominent Close Button */}
                <button
                  type="button"
                  onClick={() => setSelectedOrderDetails(null)}
                  className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-[#E8E2D5] text-slate-700 hover:text-slate-900 font-bold text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer shadow-xs active:scale-98"
                >
                  <X className="w-4 h-4 text-slate-500" />
                  <span>বন্ধ করুন (Close)</span>
                </button>

                {/* Print & Delete Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPrintingOrder(selectedOrderDetails)}
                    className="py-2.5 px-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition-all hover:scale-[1.01] active:scale-98 cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-slate-950" />
                    <span>ভাউচার ও লেবেল প্রিন্ট</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleDeleteOrder(
                        selectedOrderDetails._id || selectedOrderDetails.orderNumber,
                        selectedOrderDetails.orderNumber,
                        selectedOrderDetails.orderStatus
                      )
                    }
                    className="p-2.5 text-red-600 hover:bg-red-50 hover:text-red-700 border border-red-200 rounded-xl transition-colors cursor-pointer"
                    title="অর্ডার মুছে ফেলুন"
                    aria-label={`Delete order ${selectedOrderDetails.orderNumber}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===================== ORDER DELETE CONFIRMATION MODAL ===================== */}
        {deleteOrderTarget && (
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn"
            onClick={() => {
              if (!deletingOrder) setDeleteOrderTarget(null);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-order-modal-title"
              className="bg-white rounded-3xl max-w-md w-full p-6 border border-red-200 shadow-2xl space-y-4 animate-scaleUp"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 id="delete-order-modal-title" className="text-base font-black text-slate-900">
                    অর্ডার #{deleteOrderTarget.orderNumber} ডিলিট করবেন?
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    আপনি কি নিশ্চিত? এটি আর ফিরিয়ে আনা যাবে না। (Are you sure? This cannot be undone.)
                  </p>
                  {deleteOrderTarget.orderStatus && deleteOrderTarget.orderStatus !== 'cancelled' && (
                    <p className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-2.5 py-1.5 mt-2">
                      নোট: অর্ডারটি সক্রিয় থাকায় পণ্যের স্টক স্বয়ংক্রিয়ভাবে ইনভেন্টরিতে ফেরত যাবে।
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-stone-100">
                <button
                  type="button"
                  disabled={deletingOrder}
                  onClick={() => setDeleteOrderTarget(null)}
                  className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700 font-bold text-xs cursor-pointer disabled:opacity-50"
                >
                  বাতিল (Cancel)
                </button>
                <button
                  type="button"
                  disabled={deletingOrder}
                  onClick={confirmDeleteOrder}
                  className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md cursor-pointer disabled:opacity-60"
                >
                  {deletingOrder ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                  <span>{deletingOrder ? 'ডিলিট হচ্ছে...' : 'হ্যাঁ, ডিলিট করুন'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ===================== PRINTABLE VOUCHER & SHIPPING LABEL MODAL ===================== */}
        {printingOrder && (
          <OrderInvoiceModal
            order={printingOrder}
            onClose={() => setPrintingOrder(null)}
          />
        )}

        {/* ===================== BULK PRODUCT IMPORT MODAL ===================== */}
        <BulkProductUploadModal
          isOpen={bulkModalOpen}
          onClose={() => setBulkModalOpen(false)}
          categoriesList={effectiveCategories}
          onUploadSuccess={(count) => {
            showNotification(`${count} টি পণ্য সফলভাবে বাল্ক আপলোড হয়েছে!`, 'success');
            fetchProducts();
            fetchStats();
          }}
        />

        {/* ===================== AUTONOMOUS AI COPILOT DRAWER ===================== */}
        <AdminAICopilotModal
          isOpen={aiCopilotOpen}
          onClose={() => setAiCopilotOpen(false)}
          onRefreshData={() => {
            fetchProducts();
            fetchOrders();
            fetchStats();
            fetchCategories();
          }}
        />

        {/* ===================== PASSWORD CHANGE / FORCE STRONG PASSWORD MODAL ===================== */}
        {(passwordModalOpen || user?.mustChangePassword) && (
          <div
            className="fixed inset-0 z-[75] flex items-center justify-center bg-black/65 backdrop-blur-xs p-4 animate-fadeIn"
            onClick={() => {
              if (!user?.mustChangePassword && !changingPassword) setPasswordModalOpen(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              className="bg-white rounded-3xl max-w-md w-full p-6 border border-[#E8E2D5] shadow-2xl space-y-4 animate-scaleUp"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-[#016831]/10 text-[#016831] flex items-center justify-center shrink-0">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-[#016831]">
                      {user?.mustChangePassword ? 'শক্তিশালী পাসওয়ার্ড সেট করুন (আবশ্যক)' : 'পাসওয়ার্ড পরিবর্তন করুন'}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      কমপক্ষে ১০ অক্ষর (বড়/ছোট অক্ষর, সংখ্যা ও বিশেষ চিহ্নসহ)
                    </p>
                  </div>
                </div>
                {!user?.mustChangePassword && (
                  <button
                    type="button"
                    onClick={() => setPasswordModalOpen(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-stone-100 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {passwordError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                  {passwordError}
                </div>
              )}

              <form onSubmit={handleChangePassword} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">বর্তমান পাসওয়ার্ড</label>
                  <input
                    type="password"
                    required
                    value={passwordForm.currentPassword}
                    onChange={(e) => setPasswordForm((p) => ({ ...p, currentPassword: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E2D5] focus:border-[#016831] outline-none text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">নতুন শক্তিশালী পাসওয়ার্ড</label>
                  <input
                    type="password"
                    required
                    minLength={10}
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))}
                    placeholder="যেমন: Skg#Ghor@2026!"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E2D5] focus:border-[#016831] outline-none text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">নতুন পাসওয়ার্ড নিশ্চিত করুন</label>
                  <input
                    type="password"
                    required
                    minLength={10}
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E2D5] focus:border-[#016831] outline-none text-xs"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  {!user?.mustChangePassword && (
                    <button
                      type="button"
                      onClick={() => setPasswordModalOpen(false)}
                      className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      বাতিল
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={changingPassword}
                    className="px-5 py-2 rounded-xl bg-[#016831] hover:bg-[#014D24] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {changingPassword ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                    <span>পাসওয়ার্ড আপডেট করুন</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Floating Quick Action Button for AI Co-Pilot */}
        <div className="fixed bottom-6 right-6 z-40">
          <button
            type="button"
            onClick={() => setAiCopilotOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#014D24] to-[#016831] hover:from-emerald-900 hover:to-[#014D24] text-white shadow-xl hover:shadow-2xl hover:scale-105 transition-all cursor-pointer border border-emerald-400/40 font-bold text-xs"
            title="এআই কো-পাইলটের সাথে কথা বলুন"
          >
            <Sparkles className="w-4 h-4 text-[#F59E0B] animate-pulse" />
            <span>AI কো-পাইলট</span>
          </button>
        </div>
      </div>
    </div>
  );
}
