import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { requireStaffOrAdmin } from '@/lib/auth';
import PushSubscription from '@/models/PushSubscription';
import { broadcastPushNotification, getVapidKeys } from '@/lib/webPush';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const auth = await requireStaffOrAdmin(request);
  if (auth.error) {
    return NextResponse.json({ message: auth.error }, { status: auth.status });
  }

  try {
    await connectToDatabase();
    const { publicKey } = await getVapidKeys();
    const { searchParams } = new URL(request.url);
    const endpoint = searchParams.get('endpoint')?.trim() || '';

    const [totalSubscribers, matched] = await Promise.all([
      PushSubscription.countDocuments({ isActive: true }),
      endpoint
        ? PushSubscription.exists({ endpoint, isActive: true })
        : Promise.resolve(null),
    ]);

    return NextResponse.json({
      publicKey,
      subscribed: Boolean(matched),
      totalSubscribers,
    });
  } catch (error) {
    console.error('Admin push GET error:', error);
    return NextResponse.json(
      { message: 'পুশ সেটিংস লোড করতে সমস্যা হয়েছে' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const auth = await requireStaffOrAdmin(request);
  if (auth.error) {
    return NextResponse.json({ message: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const { subscription, deviceLabel = '' } = body || {};

    if (
      !subscription?.endpoint ||
      !subscription?.keys?.p256dh ||
      !subscription?.keys?.auth
    ) {
      return NextResponse.json(
        { message: 'সঠিক Push Subscription তথ্য পাওয়া যায়নি' },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const userAgent = request.headers.get('user-agent') || '';

    await PushSubscription.findOneAndUpdate(
      { endpoint: subscription.endpoint },
      {
        $set: {
          user: auth.user.id || null,
          role: auth.user.role || 'admin',
          endpoint: subscription.endpoint,
          keys: {
            p256dh: subscription.keys.p256dh,
            auth: subscription.keys.auth,
          },
          userAgent,
          deviceLabel: deviceLabel || 'Admin Device',
          isActive: true,
          lastUsedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    const totalSubscribers = await PushSubscription.countDocuments({
      isActive: true,
    });

    return NextResponse.json({
      success: true,
      subscribed: true,
      totalSubscribers,
      message: 'এই ডিভাইসে অর্ডার পুশ নোটিফিকেশন চালু হয়েছে!',
    });
  } catch (error) {
    console.error('Admin push POST error:', error);
    return NextResponse.json(
      { message: 'পুশ সাবস্ক্রিপশন সংরক্ষণ করতে সমস্যা হয়েছে' },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  const auth = await requireStaffOrAdmin(request);
  if (auth.error) {
    return NextResponse.json({ message: auth.error }, { status: auth.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    let endpoint = searchParams.get('endpoint')?.trim() || '';
    if (!endpoint) {
      const body = await request.json().catch(() => ({}));
      endpoint = body?.endpoint?.trim() || '';
    }

    if (!endpoint) {
      return NextResponse.json(
        { message: 'Subscription endpoint প্রয়োজন' },
        { status: 400 }
      );
    }

    await connectToDatabase();
    await PushSubscription.deleteOne({ endpoint });
    const totalSubscribers = await PushSubscription.countDocuments({
      isActive: true,
    });

    return NextResponse.json({
      success: true,
      subscribed: false,
      totalSubscribers,
      message: 'এই ডিভাইস থেকে পুশ নোটিফিকেশন বন্ধ করা হয়েছে।',
    });
  } catch (error) {
    console.error('Admin push DELETE error:', error);
    return NextResponse.json(
      { message: 'পুশ নোটিফিকেশন বন্ধ করতে সমস্যা হয়েছে' },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  const auth = await requireStaffOrAdmin(request);
  if (auth.error) {
    return NextResponse.json({ message: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const endpoint = body?.endpoint?.trim() || '';

    await connectToDatabase();
    let targets = null;
    if (endpoint) {
      targets = await PushSubscription.find({
        endpoint,
        isActive: true,
      }).lean();
    }

    const result = await broadcastPushNotification(
      {
        title: '🔔 সাতক্ষীরা ঘর — টেস্ট অর্ডার অ্যালার্ট!',
        body: 'দারুণ! নতুন অর্ডার এলে ঠিক এভাবেই মেসেঞ্জারের মতো নোটিফিকেশন পাবেন।',
        url: '/admin?tab=orders',
        tag: `test-push-${Date.now()}`,
        orderNumber: 'TEST',
      },
      targets
    );

    if (result.sent === 0) {
      return NextResponse.json(
        {
          success: false,
          result,
          message:
            'কোনো অ্যাক্টিভ সাবস্ক্রাইবড ডিভাইস পাওয়া যায়নি। প্রথমে পুশ অ্যালার্ট চালু করুন।',
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      result,
      message: `${result.sent}টি ডিভাইসে টেস্ট নোটিফিকেশন পাঠানো হয়েছে!`,
    });
  } catch (error) {
    console.error('Admin push test PUT error:', error);
    return NextResponse.json(
      { message: 'টেস্ট পুশ পাঠাতে সমস্যা হয়েছে: ' + error.message },
      { status: 500 }
    );
  }
}
