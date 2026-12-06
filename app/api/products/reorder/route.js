import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/mongodb';
import Product from '@/models/Product';
import { requireManagerOrAdmin } from '@/lib/auth';
import { invalidateCache } from '@/lib/performance';

export const dynamic = 'force-dynamic';

export async function PUT(request) {
  try {
    const authCheck = await requireManagerOrAdmin(request);
    if (authCheck.error) {
      return NextResponse.json({ message: authCheck.error }, { status: authCheck.status });
    }

    const body = await request.json();
    const { orderedIds } = body;

    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return NextResponse.json(
        { message: 'সঠিক প্রোডাক্ট সিরিয়াল তালিকা (orderedIds) প্রদান করুন' },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const bulkOps = orderedIds
      .filter((id) => id && mongoose.Types.ObjectId.isValid(id))
      .map((id, idx) => ({
        updateOne: {
          filter: { _id: id },
          update: { $set: { displayOrder: idx + 1 } },
        },
      }));

    if (bulkOps.length === 0) {
      return NextResponse.json(
        { message: 'কোনো বৈধ প্রোডাক্ট আইডি পাওয়া যায়নি' },
        { status: 400 }
      );
    }

    await Product.bulkWrite(bulkOps);

    invalidateCache('products');

    try {
      revalidatePath('/', 'layout');
      revalidatePath('/shop');
    } catch (e) {}

    return NextResponse.json({
      success: true,
      updatedCount: bulkOps.length,
      message: 'পণ্যের সিরিয়াল সফলভাবে সংরক্ষিত হয়েছে!',
    });
  } catch (error) {
    console.error('Product reorder error:', error);
    return NextResponse.json(
      { message: 'সিরিয়াল পরিবর্তন ব্যর্থ হয়েছে: ' + error.message },
      { status: 500 }
    );
  }
}
