import { NextResponse } from 'next/server';
import { readdir, unlink, stat } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { connectToDatabase } from '@/lib/mongodb';
import Media from '@/models/Media';
import Product from '@/models/Product';
import SiteContent from '@/models/SiteContent';
import Order from '@/models/Order';
import Review from '@/models/Review';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const extractFilename = (url) => {
  if (!url || typeof url !== 'string' || !url.includes('/uploads/')) return null;
  return url.split('/').pop()?.split('?')[0] || null;
};

async function collectAllUsage() {
  const [products, siteContents, orders, reviews] = await Promise.all([
    Product.find(
      { isDeleted: { $ne: true } },
      { name: 1, slug: 1, image: 1, images: 1, variations: 1, labCertificate: 1 }
    ).lean(),
    SiteContent.find({}).lean(),
    Order.find({}, { orderNumber: 1, 'items.image': 1 }).lean(),
    Review.find({}, { productSlug: 1, productName: 1, images: 1, productImage: 1 }).lean(),
  ]);

  // Map<filename, Array<{ name, slug, type }>>
  const usageMap = new Map();

  const addUsage = (url, entry) => {
    const filename = extractFilename(url);
    if (!filename) return;
    if (!usageMap.has(filename)) {
      usageMap.set(filename, []);
    }
    const list = usageMap.get(filename);
    if (!list.some((u) => u.slug === entry.slug)) {
      list.push(entry);
    }
  };

  products.forEach((p) => {
    const entry = { name: p.name, slug: p.slug, type: 'product' };
    addUsage(p.image, entry);
    addUsage(p.labCertificate, entry);
    if (Array.isArray(p.images)) {
      p.images.forEach((u) => addUsage(u, entry));
    }
    if (Array.isArray(p.variations)) {
      p.variations.forEach((v) => addUsage(v?.image, entry));
    }
  });

  const labelMap = {
    hero: 'হোমপেজ ব্যানার',
    categories: 'পণ্য ক্যাটাগরি',
    brand: 'ব্র্যান্ড লোগো',
    settings: 'সাইট সেটিংস / SEO',
    pages: 'পেজ ও পলিসি',
  };

  const walkSiteData = (val, label, slug) => {
    if (!val) return;
    if (typeof val === 'string') {
      addUsage(val, { name: label, slug, type: 'site' });
    } else if (Array.isArray(val)) {
      val.forEach((item) => walkSiteData(item, label, slug));
    } else if (typeof val === 'object') {
      Object.values(val).forEach((item) => walkSiteData(item, label, slug));
    }
  };

  siteContents.forEach((doc) => {
    const label = labelMap[doc.key] || `সাইট কনটেন্ট (${doc.key})`;
    walkSiteData(doc.data, label, `site:${doc.key}`);
  });

  orders.forEach((o) => {
    const entry = {
      name: `অর্ডার #${o.orderNumber || o._id}`,
      slug: `order:${o.orderNumber || o._id}`,
      type: 'order',
    };
    if (Array.isArray(o.items)) {
      o.items.forEach((item) => addUsage(item?.image, entry));
    }
  });

  reviews.forEach((r) => {
    const entry = {
      name: `রিভিউ (${r.productName || r.productSlug || 'পণ্য'})`,
      slug: `review:${r._id}`,
      type: 'review',
    };
    addUsage(r.productImage, entry);
    if (Array.isArray(r.images)) {
      r.images.forEach((u) => addUsage(u, entry));
    }
  });

  return usageMap;
}

export async function GET(request) {
  try {
    const adminCheck = await requireAdmin(request);
    if (adminCheck.error) {
      return NextResponse.json({ message: adminCheck.error }, { status: adminCheck.status });
    }

    await connectToDatabase();

    // 1. Collect complete usage across Products, SiteContent, Orders & Reviews
    const usageMap = await collectAllUsage();

    // 2. Fetch records from MongoDB Media collection
    const mediaDocs = await Media.find({}, { filename: 1, size: 1, contentType: 1, createdAt: 1 })
      .sort({ createdAt: -1 })
      .lean();

    const mediaMap = new Map();

    mediaDocs.forEach((doc) => {
      mediaMap.set(doc.filename, {
        id: doc._id.toString(),
        filename: doc.filename,
        url: `/uploads/${doc.filename}`,
        size: doc.size || 0,
        contentType: doc.contentType || 'image/jpeg',
        createdAt: doc.createdAt || new Date(),
        inDatabase: true,
        usedIn: usageMap.get(doc.filename) || [],
      });
    });

    // 3. Scan public/uploads directory on disk for any un-synced local files
    try {
      const uploadDir = path.join(process.cwd(), 'public', 'uploads');
      if (existsSync(uploadDir)) {
        const files = await readdir(uploadDir);
        for (const file of files) {
          if (!mediaMap.has(file) && /\.(jpe?g|png|webp|gif|avif|svg|jfif)$/i.test(file)) {
            try {
              const fileStat = await stat(path.join(uploadDir, file));
              mediaMap.set(file, {
                id: file,
                filename: file,
                url: `/uploads/${file}`,
                size: fileStat.size || 0,
                contentType: 'image/jpeg',
                createdAt: fileStat.birthtime || fileStat.mtime || new Date(),
                inDatabase: false,
                usedIn: usageMap.get(file) || [],
              });
            } catch (e) {}
          }
        }
      }
    } catch (fsErr) {
      console.warn('Could not read uploads dir:', fsErr.message);
    }

    const mediaList = Array.from(mediaMap.values()).sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    const totalBytes = mediaList.reduce((sum, item) => sum + (item.size || 0), 0);
    const unusedItems = mediaList.filter((item) => !item.usedIn || item.usedIn.length === 0);
    const unusedBytes = unusedItems.reduce((sum, item) => sum + (item.size || 0), 0);

    return NextResponse.json({
      success: true,
      count: mediaList.length,
      totalBytes,
      unusedCount: unusedItems.length,
      unusedBytes,
      media: mediaList,
    });
  } catch (err) {
    console.error('Media fetch error:', err);
    return NextResponse.json(
      { message: 'মিডিয়া লোড করতে ব্যর্থ হয়েছে: ' + err.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  return handleDeleteMedia(request);
}

export async function POST(request) {
  return handleDeleteMedia(request);
}

async function handleDeleteMedia(request) {
  try {
    const adminCheck = await requireAdmin(request);
    if (adminCheck.error) {
      return NextResponse.json({ message: adminCheck.error }, { status: adminCheck.status });
    }

    const { searchParams } = new URL(request.url);
    let filename = searchParams.get('filename');
    let filenames = [];
    let force = searchParams.get('force') === 'true';

    try {
      const body = await request.json();
      if (!filename && body.filename) filename = body.filename;
      if (Array.isArray(body.filenames)) filenames = body.filenames;
      if (body.force === true) force = true;
    } catch (e) {
      // No JSON body
    }

    const targetList = Array.from(
      new Set([
        ...(filename ? [path.basename(String(filename))] : []),
        ...filenames.map((f) => path.basename(String(f))),
      ].filter(Boolean))
    );

    if (targetList.length === 0) {
      return NextResponse.json({ message: 'ফাইলের নাম (filename বা filenames) প্রদান করুন' }, { status: 400 });
    }

    await connectToDatabase();

    const usageMap = force ? new Map() : await collectAllUsage();
    const safeToDelete = [];
    const skippedInUse = [];

    for (const fname of targetList) {
      const usedIn = usageMap.get(fname) || [];
      if (!force && usedIn.length > 0) {
        skippedInUse.push({ filename: fname, usedIn });
      } else {
        safeToDelete.push(fname);
      }
    }

    // If single delete and file is in use, return clear 400 error
    if (targetList.length === 1 && safeToDelete.length === 0 && skippedInUse.length > 0) {
      const firstUsage = skippedInUse[0].usedIn[0];
      return NextResponse.json(
        {
          message: `এই ছবিটি "${firstUsage.name}" অংশে ব্যবহৃত হচ্ছে! আগে সেখান থেকে ছবিটি সরিয়ে তবেই মুছুন।`,
          inUse: true,
          productName: firstUsage.name,
        },
        { status: 400 }
      );
    }

    let deletedCount = 0;
    let freedBytes = 0;

    if (safeToDelete.length > 0) {
      const docsToRemove = await Media.find(
        { filename: { $in: safeToDelete } },
        { size: 1 }
      ).lean();
      freedBytes = docsToRemove.reduce((sum, d) => sum + (d.size || 0), 0);

      const dbRes = await Media.deleteMany({ filename: { $in: safeToDelete } });
      deletedCount = dbRes.deletedCount || 0;

      // Also remove from local disk if present
      for (const fname of safeToDelete) {
        try {
          const filePath = path.join(process.cwd(), 'public', 'uploads', fname);
          if (existsSync(filePath)) {
            await unlink(filePath);
          }
        } catch (fsErr) {
          console.warn(`File delete from disk warning (${fname}):`, fsErr.message);
        }
      }
    }

    return NextResponse.json({
      success: true,
      deletedCount,
      requestedCount: targetList.length,
      skippedInUseCount: skippedInUse.length,
      freedBytes,
      message:
        targetList.length === 1
          ? 'ছবি সফলভাবে মুছে ফেলা হয়েছে!'
          : `${safeToDelete.length}টি অব্যবহৃত ছবি সফলভাবে মুছে ফেলা হয়েছে!`,
    });
  } catch (err) {
    console.error('Media delete error:', err);
    return NextResponse.json(
      { message: 'ছবি মুছতে ব্যর্থ হয়েছে: ' + err.message },
      { status: 500 }
    );
  }
}
