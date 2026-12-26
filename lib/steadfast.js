import { connectToDatabase } from '@/lib/mongodb';
import SiteContent from '@/models/SiteContent';

export const STEADFAST_BASE_URL = 'https://portal.packzy.com/api/v1';
export const STEADFAST_CONFIG_KEY = 'steadfastConfig';

export const STEADFAST_STATUS_BN = {
  in_review: 'রিভিউতে আছে (In Review)',
  pending: 'ডেলিভারির অপেক্ষায় (Pending)',
  delivered_approval_pending: 'ডেলিভারি অনুমোদন বাকি',
  delivered: 'ডেলিভারি সম্পন্ন (Delivered)',
  partial_delivered_approval_pending: 'আংশিক ডেলিভারি (অপেক্ষমাণ)',
  partial_delivered: 'আংশিক ডেলিভারি (Partial)',
  cancelled_approval_pending: 'বাতিল অনুমোদন বাকি',
  cancelled: 'বাতিল / রিটার্ন (Cancelled)',
  hold: 'হোল্ডে আছে (Hold)',
  in_transit: 'পথে আছে (In-Transit)',
  unknown: 'তথ্য প্রক্রিয়াধীন',
};

/**
 * Normalize Bangladeshi mobile number to 11 digits starting with 01.
 */
export function normalizeBdPhone(rawPhone) {
  const bnDigits = String(rawPhone || '').replace(/[০-৯]/g, (d) =>
    String('০১২৩৪৫৬৭৮৯'.indexOf(d))
  );
  let digits = bnDigits.replace(/[^0-9]/g, '');
  if (digits.startsWith('880') && digits.length === 13) {
    digits = digits.slice(2);
  } else if (digits.startsWith('00880') && digits.length === 15) {
    digits = digits.slice(4);
  } else if (digits.length === 10 && digits.startsWith('1')) {
    digits = '0' + digits;
  }
  return digits;
}

/**
 * Retrieve saved Steadfast API credentials from MongoDB (priority) or environment variables.
 */
export async function getSteadfastConfig() {
  await connectToDatabase();
  const doc = await SiteContent.findOne({ key: STEADFAST_CONFIG_KEY }).lean();
  const dbData = doc?.data || {};

  const isRealKey = (k) => Boolean(k && !/^mock_/i.test(k) && !/placeholder/i.test(k));

  const dbApiKey = isRealKey((dbData.apiKey || '').trim()) ? (dbData.apiKey || '').trim() : '';
  const dbSecretKey = isRealKey((dbData.secretKey || '').trim()) ? (dbData.secretKey || '').trim() : '';

  const envApiKey = isRealKey((process.env.STEADFAST_API_KEY || '').trim())
    ? (process.env.STEADFAST_API_KEY || '').trim()
    : '';
  const envSecretKey = isRealKey((process.env.STEADFAST_SECRET_KEY || '').trim())
    ? (process.env.STEADFAST_SECRET_KEY || '').trim()
    : '';

  const apiKey = dbApiKey || envApiKey;
  const secretKey = dbSecretKey || envSecretKey;
  const hasKeys = Boolean(apiKey && secretKey);
  const enabled = dbData.enabled !== undefined ? Boolean(dbData.enabled) : hasKeys;

  return {
    apiKey,
    secretKey,
    enabled: hasKeys && enabled,
    hasKeys,
    rawEnabledFlag: dbData.enabled !== false,
    source: dbApiKey && dbSecretKey ? 'database' : hasKeys ? 'env' : 'none',
    updatedAt: doc?.updatedAt || null,
  };
}

/**
 * Perform authenticated HTTP request to Steadfast Packzy API v1.
 */
export async function steadfastFetch(
  endpointPath,
  { method = 'GET', body = null, apiKey = null, secretKey = null } = {}
) {
  let activeApiKey = apiKey;
  let activeSecretKey = secretKey;

  if (!activeApiKey || !activeSecretKey) {
    const cfg = await getSteadfastConfig();
    activeApiKey = activeApiKey || cfg.apiKey;
    activeSecretKey = activeSecretKey || cfg.secretKey;
  }

  if (!activeApiKey || !activeSecretKey) {
    throw new Error('Steadfast API Key এবং Secret Key সেট করা নেই।');
  }

  const url = `${STEADFAST_BASE_URL}${endpointPath}`;
  const res = await fetch(url, {
    method,
    headers: {
      'Api-Key': activeApiKey,
      'Secret-Key': activeSecretKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
    cache: 'no-store',
  });

  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`Steadfast API অপ্রত্যাশিত উত্তর দিয়েছে (HTTP ${res.status})`);
  }

  if (!res.ok || (json?.status && Number(json.status) >= 400)) {
    const errDetail =
      json?.message ||
      (json?.errors ? Object.values(json.errors).flat().join(', ') : '') ||
      `HTTP ${res.status}`;
    throw new Error(`Steadfast Error: ${errDetail}`);
  }

  return json;
}

/**
 * Fetch merchant's real-time Steadfast account balance.
 */
export async function getSteadfastBalance(customKeys = null) {
  const data = await steadfastFetch('/get_balance', {
    method: 'GET',
    apiKey: customKeys?.apiKey,
    secretKey: customKeys?.secretKey,
  });
  return {
    status: data?.status || 200,
    currentBalance: Number(data?.current_balance ?? 0),
    raw: data,
  };
}

/**
 * Create a live parcel consignment on Steadfast Courier.
 */
export async function createSteadfastParcel(order) {
  const phone = normalizeBdPhone(order?.customer?.phone);
  if (!/^01[3-9]\d{8}$/.test(phone)) {
    throw new Error(
      `গ্রাহকের ফোন নম্বরটি (${order?.customer?.phone || 'নেই'}) সঠিক ১১ ডিজিটের বাংলাদেশি নম্বর নয়।`
    );
  }

  const addressParts = [
    order?.customer?.address,
    order?.customer?.upazila,
    order?.customer?.district,
    order?.customer?.division,
  ].filter(Boolean);
  const fullAddress =
    addressParts.join(', ') || order?.customer?.city || 'Satkhira, Bangladesh';

  const itemsNote = (order?.items || [])
    .slice(0, 4)
    .map((i) => `${i.name}${i.quantity > 1 ? ` x${i.quantity}` : ''}`)
    .join(', ');
  const combinedNote = [itemsNote, order?.customer?.notes]
    .filter(Boolean)
    .join(' | ')
    .slice(0, 250);

  const codAmount =
    order?.paymentStatus === 'paid' ? 0 : Math.max(0, Math.round(Number(order?.totalAmount || 0)));

  const payload = {
    invoice: String(order.orderNumber),
    recipient_name: String(order?.customer?.name || 'Customer').slice(0, 100),
    recipient_phone: phone,
    recipient_address: fullAddress.slice(0, 250),
    cod_amount: codAmount,
    note: combinedNote || 'Satkhira Ghor Order',
  };

  const data = await steadfastFetch('/create_order', {
    method: 'POST',
    body: payload,
  });

  const consignment = data?.consignment;
  if (!consignment?.consignment_id && !consignment?.tracking_code) {
    throw new Error(
      data?.message || 'Steadfast থেকে সঠিক Consignment ID বা Tracking Code পাওয়া যায়নি।'
    );
  }

  return {
    consignmentId: String(consignment.consignment_id || ''),
    trackingCode: String(consignment.tracking_code || ''),
    status: String(consignment.status || 'in_review'),
    message: data?.message || 'Consignment created successfully',
    raw: consignment,
  };
}

/**
 * Bulk-book multiple orders safely with controlled concurrency and per-order fault isolation.
 */
export async function createSteadfastBulkParcels(orders = []) {
  const results = [];
  const concurrency = 4;

  for (let i = 0; i < orders.length; i += concurrency) {
    const slice = orders.slice(i, i + concurrency);
    const settled = await Promise.allSettled(
      slice.map(async (order) => {
        const res = await createSteadfastParcel(order);
        return { order, res };
      })
    );

    settled.forEach((entry, idx) => {
      const targetOrder = slice[idx];
      if (entry.status === 'fulfilled') {
        results.push({
          orderId: targetOrder._id.toString(),
          orderNumber: targetOrder.orderNumber,
          success: true,
          ...entry.value.res,
        });
      } else {
        results.push({
          orderId: targetOrder._id.toString(),
          orderNumber: targetOrder.orderNumber,
          success: false,
          error: entry.reason?.message || 'বুকিং ব্যর্থ হয়েছে',
        });
      }
    });
  }

  return results;
}

/**
 * Fetch live parcel delivery status by Consignment ID or Tracking Code / Invoice.
 */
export async function getSteadfastOrderStatus({
  consignmentId = '',
  trackingCode = '',
  invoice = '',
}) {
  let endpoint = '';
  if (consignmentId && /^\d+$/.test(String(consignmentId).trim())) {
    endpoint = `/status_by_cid/${encodeURIComponent(String(consignmentId).trim())}`;
  } else if (trackingCode && !String(trackingCode).startsWith('STDF-')) {
    endpoint = `/status_by_trackingcode/${encodeURIComponent(String(trackingCode).trim())}`;
  } else if (invoice) {
    endpoint = `/status_by_invoice/${encodeURIComponent(String(invoice).trim())}`;
  } else {
    throw new Error('লাইভ ট্র্যাকিংয়ের জন্য সঠিক Consignment ID বা Tracking Code নেই।');
  }

  const data = await steadfastFetch(endpoint, { method: 'GET' });
  return {
    deliveryStatus: String(data?.delivery_status || 'unknown'),
    raw: data,
  };
}

/**
 * Map Steadfast delivery_status onto internal Satkhira Ghor orderStatus safely.
 */
export function mapSteadfastStatusToOrderStatus(deliveryStatus, currentOrderStatus) {
  const s = String(deliveryStatus || '').toLowerCase();
  if (s === 'delivered') {
    return 'delivered';
  }
  if (s === 'cancelled') {
    return 'cancelled';
  }
  if (s === 'hold') {
    return 'hold';
  }
  if (
    ['in_review', 'pending', 'delivered_approval_pending', 'partial_delivered_approval_pending', 'partial_delivered'].includes(s)
  ) {
    if (['pending', 'processing', 'hold'].includes(currentOrderStatus)) {
      return 'shipped';
    }
  }
  return currentOrderStatus;
}
