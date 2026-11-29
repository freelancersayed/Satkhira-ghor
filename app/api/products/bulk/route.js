import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { connectToDatabase } from '@/lib/mongodb';
import Product from '@/models/Product';
import { requireAdmin } from '@/lib/auth';
import { invalidateCache } from '@/lib/performance';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const adminCheck = await requireAdmin(request);
    if (adminCheck.error) {
      return NextResponse.json({ message: adminCheck.error }, { status: adminCheck.status });
    }

    const { action, productIds, value } = await request.json();

    if (!action || !Array.isArray(productIds) || productIds.length === 0) {
      return NextResponse.json(
        { message: 'অ্যাকশন এবং অন্তত একটি পণ্য নির্বাচন করুন' },
        { status: 400 }
      );
    }

    await connectToDatabase();

    let updateDoc = {};
    let message = '';

    if (action === 'status') {
      const targetStatus = value === 'draft' ? 'draft' : 'active';
      updateDoc = { status: targetStatus };
      message = `${productIds.length}টি পণ্যের স্ট্যাটাস "${targetStatus === 'active' ? 'সক্রিয়' : 'ড্রাফট'}" করা হয়েছে।`;
    } else if (action === 'stock') {
      const stockNum = Math.max(0, parseInt(value, 10) || 0);
      updateDoc = { stock: stockNum };
      message = `${productIds.length}টি পণ্যের স্টক ${stockNum} টি নির্ধারণ করা হয়েছে।`;
    } else if (action === 'category') {
      const { category, categoryName } = typeof value === 'object' ? value : { category: value, categoryName: value };
      updateDoc = { category, categoryName };
      message = `${productIds.length}টি পণ্যের ক্যাটাগরি পরিবর্তন করা হয়েছে।`;
    } else if (action === 'delete') {
      updateDoc = { isDeleted: true };
      message = `${productIds.length}টি পণ্য সফলভাবে মুছে ফেলা হয়েছে।`;
    } else {
      return NextResponse.json({ message: 'অবৈধ বাল্ক অ্যাকশন' }, { status: 400 });
    }

    const result = await Product.updateMany(
      { _id: { $in: productIds } },
      { $set: updateDoc }
    );

    invalidateCache('products');

    try {
      revalidatePath('/', 'layout');
      revalidatePath('/shop');
    } catch (e) {}

    return NextResponse.json({
      success: true,
      modifiedCount: result.modifiedCount,
      message,
    });
  } catch (err) {
    console.error('Bulk products error:', err);
    return NextResponse.json(
      { message: 'বাল্ক অ্যাকশন ব্যর্থ হয়েছে: ' + err.message },
      { status: 500 }
    );
  }
}
