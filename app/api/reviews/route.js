import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/mongodb';
import Review from '@/models/Review';
import Product from '@/models/Product';
import Order from '@/models/Order';
import { getSessionUser, requireStaffOrAdmin } from '@/lib/auth';
import { sanitizeBase64 } from '@/lib/performance';

export const dynamic = 'force-dynamic';

// Helper to recalculate a product's approved review stats
async function updateProductReviewStats(productId) {
  if (!productId || !mongoose.Types.ObjectId.isValid(productId)) return;
  try {
    const approvedReviews = await Review.find({
      product: productId,
      $or: [{ status: 'approved' }, { isApproved: true }],
    }).select('rating').lean();

    const count = approvedReviews.length;
    const avg =
      count > 0
        ? Number((approvedReviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / count).toFixed(1))
        : 0;

    await Product.findByIdAndUpdate(productId, {
      rating: avg,
      reviewCount: count,
    });
  } catch (err) {
    console.error('Failed to update product review stats:', err);
  }
}

// GET: Fetch reviews for a product or all reviews for admin
export async function GET(request) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const slug = searchParams.get('slug');
    const productId = searchParams.get('productId');
    const all = searchParams.get('all');

    // Admin / Staff requesting all reviews for moderation
    if (all === 'true') {
      const user = await getSessionUser(request);
      if (!user || !['admin', 'manager', 'staff'].includes(user.role)) {
        return NextResponse.json({ message: 'অননুমোদিত অ্যাক্সেস' }, { status: 403 });
      }

      const reviews = await Review.find({}).sort({ createdAt: -1 }).lean();
      return NextResponse.json({ success: true, reviews });
    }

    // Public product-specific reviews: only approved reviews (strip private userPhone)
    const query = {
      $or: [{ status: 'approved' }, { isApproved: true }],
    };

    if (productId && mongoose.Types.ObjectId.isValid(productId)) {
      query.product = productId;
    } else if (slug || productId) {
      query.productSlug = slug || productId;
    }

    const reviews = await Review.find(query)
      .select('-userPhone')
      .sort({ createdAt: -1 })
      .lean();

    // Calculate rating breakdown
    const totalReviews = reviews.length;
    let sumRating = 0;
    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

    reviews.forEach((r) => {
      const rate = Math.round(Number(r.rating)) || 5;
      sumRating += Number(r.rating) || 0;
      if (distribution[rate] !== undefined) {
        distribution[rate]++;
      }
    });

    const averageRating = totalReviews > 0 ? Number((sumRating / totalReviews).toFixed(1)) : 0;

    return NextResponse.json({
      success: true,
      reviews,
      stats: {
        totalReviews,
        averageRating,
        distribution,
      },
    });
  } catch (error) {
    console.error('Reviews GET error:', error);
    return NextResponse.json(
      { message: 'রিভিউ লোড করতে ব্যর্থ হয়েছে: ' + error.message },
      { status: 500 }
    );
  }
}

// POST: Submit a new review (supports both guest & logged-in customers)
export async function POST(request) {
  try {
    const user = await getSessionUser(request);
    await connectToDatabase();

    const body = await request.json();
    const {
      productId,
      productSlug,
      rating,
      comment,
      images = [],
      orderId = '',
      productName,
      productImage,
      userName = '',
      userPhone = '',
      district = '',
    } = body;

    const cleanName = (userName || user?.name || '').trim();
    const rawPhone = (userPhone || user?.phone || '').trim();
    const cleanPhone = rawPhone
      .replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d))
      .replace(/[^0-9]/g, '');
    const cleanDistrict = (district || '').trim();

    if (!cleanName) {
      return NextResponse.json(
        { message: 'দয়া করে আপনার নাম লিখুন' },
        { status: 400 }
      );
    }

    if (!rating || Number(rating) < 1 || Number(rating) > 5) {
      return NextResponse.json(
        { message: 'দয়া করে ১ থেকে ৫ এর মধ্যে রেটিং নির্বাচন করুন' },
        { status: 400 }
      );
    }

    if (!comment || !comment.trim()) {
      return NextResponse.json(
        { message: 'দয়া করে আপনার মতামত বা রিভিউ লিখুন' },
        { status: 400 }
      );
    }

    // Find the product
    let product = null;
    if (productId && mongoose.Types.ObjectId.isValid(productId)) {
      product = await Product.findById(productId);
    }
    if (!product && (productSlug || productId)) {
      const searchSlug = productSlug || productId;
      product = await Product.findOne({
        $or: [{ slug: searchSlug }, { slug: String(searchSlug).toLowerCase() }],
      });
    }
    if (!product && productName) {
      product = await Product.findOne({ name: productName });
    }

    if (!product) {
      return NextResponse.json(
        { message: 'পণ্যটি ডাটাবেজে পাওয়া যায়নি' },
        { status: 404 }
      );
    }

    // Check if verified purchaser (by logged-in user ID or submitted 11-digit phone number)
    let isVerifiedPurchase = false;
    try {
      const phoneOrUserConditions = [];
      if (user?.id) phoneOrUserConditions.push({ user: user.id });
      if (cleanPhone.length >= 10) phoneOrUserConditions.push({ 'customer.phone': cleanPhone });

      if (phoneOrUserConditions.length > 0) {
        const orderMatch = await Order.findOne({
          $or: phoneOrUserConditions,
          'items.productId': { $in: [product._id.toString(), product.slug, productId].filter(Boolean) },
        });
        if (orderMatch) {
          isVerifiedPurchase = true;
        }
      }
    } catch (e) {
      // Non-fatal
    }

    // Only reuse/update an existing review for logged-in users; guests always create a new entry
    let review = null;
    if (user?.id) {
      review = await Review.findOne({
        user: user.id,
        product: product._id,
      });
    }

    const rawImages = Array.isArray(images)
      ? images.filter(Boolean).slice(0, 3)
      : typeof images === 'string' && images
      ? [images]
      : [];

    const imgKey = user?.id || (cleanPhone || 'guest');
    const finalImages = await sanitizeBase64(rawImages, `rev_${imgKey}`);
    const finalProductImage = await sanitizeBase64(productImage || product.image, `rev_prod_${product._id}`);

    const isAdmin = Boolean(user && ['admin', 'manager'].includes(user.role));
    const initialStatus = isAdmin ? 'approved' : 'pending';
    const initialApproved = isAdmin;

    if (review) {
      review.rating = Number(rating);
      review.comment = comment.trim();
      review.images = finalImages;
      review.userName = cleanName || review.userName;
      review.userPhone = cleanPhone || rawPhone || review.userPhone;
      review.district = cleanDistrict || review.district || '';
      review.productName = product.name;
      review.productSlug = product.slug;
      review.productImage = finalProductImage;
      if (isVerifiedPurchase) review.isVerifiedPurchase = true;
      if (!isAdmin) {
        review.status = 'pending';
        review.isApproved = false;
      }
      await review.save();
    } else {
      review = await Review.create({
        user: user?.id || null,
        userName: cleanName,
        userPhone: cleanPhone || rawPhone || '',
        district: cleanDistrict,
        product: product._id,
        productName: product.name,
        productSlug: product.slug,
        productImage: finalProductImage,
        rating: Number(rating),
        comment: comment.trim(),
        images: finalImages,
        orderId: orderId || '',
        isVerifiedPurchase,
        status: initialStatus,
        isApproved: initialApproved,
      });
    }

    // Update product rating if approved
    await updateProductReviewStats(product._id);

    const safeReview = review.toObject ? review.toObject() : { ...review };
    delete safeReview.userPhone;

    return NextResponse.json({
      success: true,
      message: isAdmin
        ? 'আপনার রিভিউ সরাসরি প্রকাশিত হয়েছে!'
        : 'ধন্যবাদ! আপনার মূল্যবান রিভিউ সফলভাবে জমা হয়েছে এবং অনুমোদনের পর প্রকাশিত হবে।',
      review: safeReview,
    });
  } catch (error) {
    console.error('Reviews POST error:', error);
    return NextResponse.json(
      { message: 'রিভিউ সাবমিট ব্যর্থ হয়েছে: ' + (error.message || 'অজানা ত্রুটি') },
      { status: 500 }
    );
  }
}

// PATCH: Moderate a review (Approve / Reject / Pending)
export async function PATCH(request) {
  try {
    const authCheck = await requireStaffOrAdmin(request);
    if (authCheck.error) {
      return NextResponse.json({ message: authCheck.error }, { status: authCheck.status });
    }

    await connectToDatabase();
    const body = await request.json();
    const { id, status } = body;

    if (!id || !['approved', 'rejected', 'pending', 'hidden'].includes(status)) {
      return NextResponse.json(
        { message: 'সঠিক রিভিউ আইডি এবং স্ট্যাটাস প্রদান করুন' },
        { status: 400 }
      );
    }

    const review = await Review.findById(id);
    if (!review) {
      return NextResponse.json({ message: 'রিভিউ পাওয়া যায়নি' }, { status: 404 });
    }

    review.status = status;
    review.isApproved = status === 'approved';
    await review.save();

    // Recalculate stats for the related product
    await updateProductReviewStats(review.product);

    return NextResponse.json({
      success: true,
      message:
        status === 'approved'
          ? 'রিভিউটি অনুমোদন করা হয়েছে!'
          : status === 'rejected'
          ? 'রিভিউটি বাতিল করা হয়েছে!'
          : 'রিভিউটি অপেক্ষমানে রাখা হয়েছে!',
      review,
    });
  } catch (error) {
    console.error('Reviews PATCH error:', error);
    return NextResponse.json(
      { message: 'রিভিউ আপডেট করতে সমস্যা হয়েছে: ' + error.message },
      { status: 500 }
    );
  }
}

// DELETE: Remove a review (by admin or author)
export async function DELETE(request) {
  try {
    const user = await getSessionUser(request);
    if (!user) {
      return NextResponse.json({ message: 'অননুমোদিত অনুরোধ' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const reviewId = searchParams.get('id');

    if (!reviewId) {
      return NextResponse.json({ message: 'রিভিউ আইডি আবশ্যক' }, { status: 400 });
    }

    await connectToDatabase();

    const review = await Review.findById(reviewId);
    if (!review) {
      return NextResponse.json({ message: 'রিভিউ পাওয়া যায়নি' }, { status: 404 });
    }

    const isAdmin = ['admin', 'manager'].includes(user.role);
    if (review.user?.toString() !== user.id && !isAdmin) {
      return NextResponse.json({ message: 'শুধুমাত্র নিজের রিভিউ ডিলিট করা যাবে' }, { status: 403 });
    }

    const productId = review.product;
    await Review.findByIdAndDelete(reviewId);

    // Recalculate product rating
    if (productId) {
      await updateProductReviewStats(productId);
    }

    return NextResponse.json({ success: true, message: 'রিভিউটি মুছে ফেলা হয়েছে' });
  } catch (error) {
    console.error('Reviews DELETE error:', error);
    return NextResponse.json(
      { message: 'মুছে ফেলতে ব্যর্থ হয়েছে: ' + error.message },
      { status: 500 }
    );
  }
}
