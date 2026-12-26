import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import SiteContent from '@/models/SiteContent';
import Order from '@/models/Order';
import { requireAdmin, requireStaffOrAdmin } from '@/lib/auth';
import { invalidateCache } from '@/lib/performance';
import {
  STEADFAST_CONFIG_KEY,
  getSteadfastConfig,
  getSteadfastBalance,
  getSteadfastOrderStatus,
  mapSteadfastStatusToOrderStatus,
  createSteadfastBulkParcels,
} from '@/lib/steadfast';

export const dynamic = 'force-dynamic';

function maskSecret(val) {
  const s = String(val || '').trim();
  if (!s) return '';
  if (s.length <= 6) return '••••••';
  return `${s.slice(0, 4)}••••${s.slice(-4)}`;
}

/**
 * GET /api/admin/steadfast
 * Returns Steadfast configuration status (masked keys) and optionally checks live balance (?checkBalance=1).
 */
export async function GET(request) {
  const auth = await requireStaffOrAdmin(request);
  if (auth.error) {
    return NextResponse.json({ message: auth.error }, { status: auth.status });
  }

  try {
    const cfg = await getSteadfastConfig();
    const { searchParams } = new URL(request.url);
    const shouldCheckBalance = searchParams.get('checkBalance') === '1';

    let balanceInfo = null;
    let balanceError = '';

    if (shouldCheckBalance && cfg.hasKeys) {
      try {
        balanceInfo = await getSteadfastBalance({
          apiKey: cfg.apiKey,
          secretKey: cfg.secretKey,
        });
      } catch (err) {
        balanceError = err.message;
      }
    }

    return NextResponse.json({
      hasKeys: cfg.hasKeys,
      enabled: cfg.enabled,
      rawEnabledFlag: cfg.rawEnabledFlag,
      source: cfg.source,
      apiKeyMasked: maskSecret(cfg.apiKey),
      secretKeyMasked: maskSecret(cfg.secretKey),
      updatedAt: cfg.updatedAt,
      balance: balanceInfo ? balanceInfo.currentBalance : null,
      balanceError,
    });
  } catch (error) {
    console.error('Steadfast config GET error:', error);
    return NextResponse.json(
      { message: 'Steadfast সেটিংস লোড করতে সমস্যা হয়েছে' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/steadfast
 * Save API Key & Secret Key securely in MongoDB, or test live balance without saving.
 */
export async function POST(request) {
  const auth = await requireAdmin(request);
  if (auth.error) {
    return NextResponse.json({ message: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const { action = 'save', apiKey = '', secretKey = '', enabled = true } = body || {};

    await connectToDatabase();
    const existingDoc = await SiteContent.findOne({ key: STEADFAST_CONFIG_KEY }).lean();
    const existing = existingDoc?.data || {};

    const isRealKey = (k) => Boolean(k && !/^mock_/i.test(k) && !/placeholder/i.test(k));

    // Preserve existing stored keys if user didn't overwrite masked fields
    const envApi = isRealKey((process.env.STEADFAST_API_KEY || '').trim())
      ? (process.env.STEADFAST_API_KEY || '').trim()
      : '';
    const envSec = isRealKey((process.env.STEADFAST_SECRET_KEY || '').trim())
      ? (process.env.STEADFAST_SECRET_KEY || '').trim()
      : '';

    const resolvedApiKey =
      apiKey && !String(apiKey).includes('••••')
        ? String(apiKey).trim()
        : (existing.apiKey || envApi || '').trim();
    const resolvedSecretKey =
      secretKey && !String(secretKey).includes('••••')
        ? String(secretKey).trim()
        : (existing.secretKey || envSec || '').trim();

    if (action === 'test_balance') {
      if (!resolvedApiKey || !resolvedSecretKey) {
        return NextResponse.json(
          { message: 'টেস্ট করার আগে Api-Key এবং Secret-Key উভয়ই লিখুন।' },
          { status: 400 }
        );
      }

      const bal = await getSteadfastBalance({
        apiKey: resolvedApiKey,
        secretKey: resolvedSecretKey,
      });

      return NextResponse.json({
        success: true,
        currentBalance: bal.currentBalance,
        message: `কানেকশন সফল! বর্তমান Steadfast ব্যালেন্স: ৳${bal.currentBalance}`,
      });
    }

    if (!resolvedApiKey || !resolvedSecretKey) {
      return NextResponse.json(
        { message: 'অনুগ্রহ করে Steadfast API Key এবং Secret Key প্রদান করুন।' },
        { status: 400 }
      );
    }

    await SiteContent.findOneAndUpdate(
      { key: STEADFAST_CONFIG_KEY },
      {
        $set: {
          key: STEADFAST_CONFIG_KEY,
          data: {
            apiKey: resolvedApiKey,
            secretKey: resolvedSecretKey,
            enabled: Boolean(enabled),
          },
          updatedBy: auth.user.phone || 'admin',
        },
      },
      { upsert: true, new: true }
    );

    // Optional live verification after save
    let currentBalance = null;
    let verifyWarning = '';
    if (enabled) {
      try {
        const bal = await getSteadfastBalance({
          apiKey: resolvedApiKey,
          secretKey: resolvedSecretKey,
        });
        currentBalance = bal.currentBalance;
      } catch (err) {
        verifyWarning = err.message;
      }
    }

    return NextResponse.json({
      success: true,
      hasKeys: true,
      enabled: Boolean(enabled),
      apiKeyMasked: maskSecret(resolvedApiKey),
      secretKeyMasked: maskSecret(resolvedSecretKey),
      currentBalance,
      verifyWarning,
      message:
        currentBalance !== null
          ? `Steadfast API সংরক্ষিত ও যাচাই সফল! (ব্যালেন্স: ৳${currentBalance})`
          : 'Steadfast API সেটিংস সংরক্ষিত হয়েছে।',
    });
  } catch (error) {
    console.error('Steadfast POST error:', error);
    return NextResponse.json(
      { message: error.message || 'Steadfast অপারেশন ব্যর্থ হয়েছে' },
      { status: 400 }
    );
  }
}

/**
 * PUT /api/admin/steadfast
 * Sync live Steadfast parcel statuses for active shipped orders (or a single orderId).
 */
export async function PUT(request) {
  const auth = await requireStaffOrAdmin(request);
  if (auth.error) {
    return NextResponse.json({ message: auth.error }, { status: auth.status });
  }

  try {
    const cfg = await getSteadfastConfig();
    if (!cfg.enabled) {
      return NextResponse.json(
        { message: 'লাইভ স্ট্যাটাস সিঙ্ক করতে প্রথমে Steadfast API Key যুক্ত ও চালু করুন।' },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const singleOrderId = body?.orderId || '';

    await connectToDatabase();

    const query = singleOrderId
      ? { _id: singleOrderId, 'courierBooking.isBooked': true }
      : {
          'courierBooking.isBooked': true,
          'courierBooking.consignmentId': { $regex: /^\d+$/ },
          orderStatus: { $in: ['shipped', 'processing', 'pending', 'hold'] },
        };

    const orders = await Order.find(query).limit(30);
    if (!orders.length) {
      return NextResponse.json({
        success: true,
        syncedCount: 0,
        message: 'সিঙ্ক করার মতো কোনো সক্রিয় Steadfast পার্সেল পাওয়া যায়নি।',
      });
    }

    let syncedCount = 0;
    const updates = [];

    for (const order of orders) {
      try {
        const resStatus = await getSteadfastOrderStatus({
          consignmentId: order.courierBooking?.consignmentId,
          trackingCode: order.courierBooking?.trackingCode,
          invoice: order.orderNumber,
        });

        const deliveryStatus = resStatus.deliveryStatus;
        order.courierBooking.status = deliveryStatus;

        const nextOrderStatus = mapSteadfastStatusToOrderStatus(
          deliveryStatus,
          order.orderStatus
        );
        if (nextOrderStatus && nextOrderStatus !== order.orderStatus) {
          order.orderStatus = nextOrderStatus;
          if (nextOrderStatus === 'delivered' && order.paymentMethod === 'cod') {
            order.paymentStatus = 'paid';
          }
        }

        await order.save();
        syncedCount += 1;
        updates.push({
          orderId: order._id.toString(),
          orderNumber: order.orderNumber,
          deliveryStatus,
          orderStatus: order.orderStatus,
        });
      } catch (err) {
        console.warn(`Steadfast sync skipped for #${order.orderNumber}:`, err.message);
      }
    }

    invalidateCache('admin_stats');

    return NextResponse.json({
      success: true,
      syncedCount,
      updates,
      message: `${syncedCount}টি অর্ডারের লাইভ Steadfast স্ট্যাটাস আপডেট করা হয়েছে!`,
    });
  } catch (error) {
    console.error('Steadfast live sync error:', error);
    return NextResponse.json(
      { message: 'লাইভ স্ট্যাটাস সিঙ্ক করতে সমস্যা হয়েছে: ' + error.message },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/admin/steadfast
 * Bulk-book multiple selected unbooked orders into Live Steadfast Courier.
 */
export async function PATCH(request) {
  const auth = await requireStaffOrAdmin(request);
  if (auth.error) {
    return NextResponse.json({ message: auth.error }, { status: auth.status });
  }

  try {
    const cfg = await getSteadfastConfig();
    if (!cfg.enabled) {
      return NextResponse.json(
        { message: 'বাল্ক বুকিং করতে প্রথমে Steadfast API Key যুক্ত ও চালু করুন।' },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const orderIds = Array.isArray(body?.orderIds) ? body.orderIds.filter(Boolean) : [];
    if (orderIds.length === 0) {
      return NextResponse.json(
        { message: 'কমপক্ষে একটি অর্ডার নির্বাচন করুন।' },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const orders = await Order.find({
      _id: { $in: orderIds },
      $or: [
        { 'courierBooking.isBooked': { $ne: true } },
        { 'courierBooking.consignmentId': { $in: ['', null] } },
      ],
    }).limit(50);

    if (!orders.length) {
      return NextResponse.json(
        { message: 'নির্বাচিত অর্ডারগুলো ইতিমধ্যেই বুক করা অথবা পাওয়া যায়নি।' },
        { status: 400 }
      );
    }

    const results = await createSteadfastBulkParcels(orders);
    let bookedCount = 0;
    let failedCount = 0;

    for (const r of results) {
      if (r.success) {
        const orderDoc = orders.find((o) => o._id.toString() === r.orderId);
        if (orderDoc) {
          orderDoc.courierBooking = {
            isBooked: true,
            courierName: 'Steadfast Courier',
            trackingCode: r.trackingCode,
            consignmentId: r.consignmentId,
            bookedAt: new Date(),
            status: r.status || 'in_review',
          };
          if (['pending', 'processing', 'hold'].includes(orderDoc.orderStatus)) {
            orderDoc.orderStatus = 'shipped';
          }
          await orderDoc.save();
          bookedCount += 1;
        }
      } else {
        failedCount += 1;
      }
    }

    invalidateCache('admin_stats');

    return NextResponse.json({
      success: bookedCount > 0,
      bookedCount,
      failedCount,
      results,
      message:
        failedCount > 0
          ? `${bookedCount}টি পার্সেল বুক হয়েছে, ${failedCount}টি ব্যর্থ হয়েছে।`
          : `${bookedCount}টি পার্সেল সফলভাবে Steadfast-এ বুক হয়েছে!`,
    });
  } catch (error) {
    console.error('Steadfast bulk booking error:', error);
    return NextResponse.json(
      { message: 'বাল্ক কুরিয়ার বুকিং ব্যর্থ হয়েছে: ' + error.message },
      { status: 500 }
    );
  }
}
