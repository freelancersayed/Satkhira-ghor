import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import Order from '@/models/Order';
import { requireStaffOrAdmin } from '@/lib/auth';
import { invalidateCache } from '@/lib/performance';
import {
  getSteadfastConfig,
  createSteadfastParcel,
  getSteadfastOrderStatus,
  mapSteadfastStatusToOrderStatus,
  STEADFAST_STATUS_BN,
} from '@/lib/steadfast';

export const dynamic = 'force-dynamic';

/**
 * POST /api/orders/[id]/book-courier
 * Books parcel directly into Live Steadfast Courier API when configured.
 */
export async function POST(request, { params }) {
  try {
    const authCheck = await requireStaffOrAdmin(request);
    if (authCheck.error) {
      return NextResponse.json(
        { message: authCheck.error },
        { status: authCheck.status }
      );
    }

    const { id } = params;
    const body = await request.json().catch(() => ({}));
    const { courierName = 'Steadfast Courier' } = body;

    await connectToDatabase();

    const order = await Order.findById(id);
    if (!order) {
      return NextResponse.json({ message: 'অর্ডারটি খুঁজে পাওয়া যায়নি' }, { status: 404 });
    }

    if (order.courierBooking?.isBooked && order.courierBooking?.consignmentId) {
      return NextResponse.json(
        {
          message: `এই অর্ডারটি ইতিমধ্যে বুক করা আছে (Tracking: ${order.courierBooking.trackingCode})`,
          order,
        },
        { status: 400 }
      );
    }

    const steadfastCfg = await getSteadfastConfig();

    if (!steadfastCfg.enabled) {
      return NextResponse.json(
        {
          message:
            'Steadfast Live API কী সেট করা নেই। অ্যাডমিন প্যানেলের "ওয়েবসাইট সেটিংস → কুরিয়ার ও স্টিডফাস্ট" ট্যাবে আপনার Api-Key ও Secret-Key সেভ করুন।',
        },
        { status: 400 }
      );
    }

    // Call Real Steadfast Packzy API v1 (/create_order)
    const bookingResult = await createSteadfastParcel(order);

    order.courierBooking = {
      isBooked: true,
      courierName,
      trackingCode: bookingResult.trackingCode,
      consignmentId: bookingResult.consignmentId,
      bookedAt: new Date(),
      status: bookingResult.status || 'in_review',
    };

    if (['pending', 'processing', 'hold'].includes(order.orderStatus)) {
      order.orderStatus = 'shipped';
    }

    await order.save();
    invalidateCache('admin_stats');

    return NextResponse.json({
      success: true,
      live: true,
      message: `Steadfast-এ লাইভ পার্সেল বুকিং সম্পন্ন হয়েছে! ট্র্যাকিং: ${bookingResult.trackingCode} (CID: ${bookingResult.consignmentId})`,
      order,
    });
  } catch (error) {
    console.error('Courier booking error:', error);
    return NextResponse.json(
      { message: 'পার্সেল বুক করতে সমস্যা হয়েছে: ' + error.message },
      { status: 500 }
    );
  }
}

/**
 * GET /api/orders/[id]/book-courier
 * Fetch and update live Steadfast parcel status for this single order.
 */
export async function GET(request, { params }) {
  try {
    const authCheck = await requireStaffOrAdmin(request);
    if (authCheck.error) {
      return NextResponse.json(
        { message: authCheck.error },
        { status: authCheck.status }
      );
    }

    const { id } = params;
    await connectToDatabase();

    const order = await Order.findById(id);
    if (!order) {
      return NextResponse.json({ message: 'অর্ডারটি খুঁজে পাওয়া যায়নি' }, { status: 404 });
    }

    if (!order.courierBooking?.isBooked) {
      return NextResponse.json(
        { message: 'এই অর্ডারটি এখনো Steadfast-এ বুক করা হয়নি' },
        { status: 400 }
      );
    }

    const steadfastCfg = await getSteadfastConfig();
    if (!steadfastCfg.enabled) {
      return NextResponse.json(
        { message: 'Steadfast Live API কী কনফিগার করা নেই' },
        { status: 400 }
      );
    }

    const { deliveryStatus } = await getSteadfastOrderStatus({
      consignmentId: order.courierBooking?.consignmentId,
      trackingCode: order.courierBooking?.trackingCode,
      invoice: order.orderNumber,
    });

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
    invalidateCache('admin_stats');

    return NextResponse.json({
      success: true,
      deliveryStatus,
      deliveryStatusLabel: STEADFAST_STATUS_BN[deliveryStatus] || deliveryStatus,
      order,
    });
  } catch (error) {
    console.error('Steadfast single status fetch error:', error);
    return NextResponse.json(
      { message: 'লাইভ স্ট্যাটাস আনতে সমস্যা হয়েছে: ' + error.message },
      { status: 500 }
    );
  }
}
