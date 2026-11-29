import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import User from '@/models/User';
import Product from '@/models/Product';
import Coupon from '@/models/Coupon';
import { products } from '@/data/products';
import { hashPassword, requireAdmin, validatePasswordStrength } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(
    { message: 'Method not allowed' },
    { status: 405 }
  );
}

export async function POST(request) {
  // Strictly disabled in production and disabled unless explicitly enabled via env flag
  if (process.env.NODE_ENV === 'production' || process.env.ENABLE_DB_SEED !== 'true') {
    return NextResponse.json(
      { message: 'ডাটাবেজ সিড এন্ডপয়েন্টটি নিরাপত্তার জন্য বন্ধ রয়েছে।' },
      { status: 403 }
    );
  }

  try {
    const adminCheck = await requireAdmin(request);
    if (adminCheck.error) {
      return NextResponse.json(
        { message: adminCheck.error },
        { status: adminCheck.status }
      );
    }

    const body = await request.json().catch(() => ({}));
    if (body?.confirmSeed !== 'CONFIRM_SEED') {
      return NextResponse.json(
        { message: 'দ্বিতীয় ধাপের নিশ্চিতকরণ (confirmSeed) আবশ্যক।' },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const adminEmail = process.env.DEFAULT_ADMIN_EMAIL;
    const adminPhone = process.env.DEFAULT_ADMIN_PHONE;
    const adminPassword = process.env.DEFAULT_ADMIN_PASSWORD;

    if (adminPhone && adminPassword) {
      const strength = validatePasswordStrength(adminPassword, true);
      if (!strength.valid) {
        return NextResponse.json(
          { message: 'DEFAULT_ADMIN_PASSWORD দুর্বল: ' + strength.message },
          { status: 400 }
        );
      }
      const existingAdmin = await User.findOne({ phone: adminPhone });
      if (!existingAdmin) {
        const hashedPassword = await hashPassword(adminPassword);
        await User.create({
          name: 'সাতক্ষীরা ঘর অ্যাডমিন (Admin)',
          phone: adminPhone,
          email: adminEmail || '',
          password: hashedPassword,
          role: 'admin',
          address: 'শ্যামনগর রোড, সাতক্ষীরা সদর',
          city: 'সাতক্ষীরা',
        });
      }
    }

    const couponCount = await Coupon.countDocuments();
    if (couponCount === 0) {
      await Coupon.insertMany([
        {
          code: 'SATKHIRA100',
          description: '১০০ টাকা ফ্ল্যাট ছাড়',
          discountType: 'fixed',
          discountAmount: 100,
          minOrderAmount: 1000,
          usageLimit: 500,
          isActive: true,
        },
        {
          code: 'SUNDARBAN',
          description: '১০% বিশেষ ছাড়',
          discountType: 'percentage',
          discountAmount: 10,
          minOrderAmount: 1500,
          maxDiscountAmount: 300,
          usageLimit: 300,
          isActive: true,
        },
      ]);
    }

    const productCount = await Product.countDocuments();
    let seededProductsCount = 0;

    if (productCount === 0 && products && products.length > 0) {
      const productsToInsert = products.map((p) => ({
        name: p.name,
        nameEn: p.nameEn || '',
        slug: p.slug,
        category: p.category,
        categoryName: p.categoryName,
        price: p.price,
        originalPrice: p.originalPrice || null,
        unit: p.unit || '১ কেজি',
        rating: 0,
        reviewCount: 0,
        stock: p.stock ?? 0,
        badge: p.badge || '',
        badgeType: p.badgeType || 'forest',
        image: p.image,
        images: p.images || [p.image],
        shortDescription: p.shortDescription || '',
        description: p.description || '',
        origin: p.origin || 'সুন্দরবন, সাতক্ষীরা',
        harvestDate: p.harvestDate || '',
        benefits: p.benefits || [],
        nutritionalInfo: p.nutritionalInfo || {},
        isFeatured: Boolean(p.isFeatured),
      }));

      await Product.insertMany(productsToInsert);
      seededProductsCount = productsToInsert.length;
    }

    return NextResponse.json({
      success: true,
      message: 'ডেভেলপমেন্ট সিড সম্পন্ন হয়েছে!',
      seededProductsCount,
      totalProducts: await Product.countDocuments(),
    });
  } catch (error) {
    console.error('Seed error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'ডাটাবেজ সিড করার সময় সমস্যা হয়েছে: ' + error.message,
      },
      { status: 500 }
    );
  }
}
