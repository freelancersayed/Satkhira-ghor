import { NextResponse } from 'next/server';
import { readdir, unlink, stat } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { connectToDatabase } from '@/lib/mongodb';
import Media from '@/models/Media';
import Product from '@/models/Product';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const adminCheck = await requireAdmin(request);
    if (adminCheck.error) {
      return NextResponse.json({ message: adminCheck.error }, { status: adminCheck.status });
    }

    await connectToDatabase();

    // 1. Fetch all products to track image usage
    const products = await Product.find(
      { isDeleted: { $ne: true } },
      { name: 1, slug: 1, image: 1, images: 1 }
    ).lean();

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
        usedIn: [],
      });
    });

    // 3. Scan public/uploads directory on disk
    try {
      const uploadDir = path.join(process.cwd(), 'public', 'uploads');
      if (existsSync(uploadDir)) {
        const files = await readdir(uploadDir);
        for (const file of files) {
          if (!mediaMap.has(file) && /\.(jpe?g|png|webp|gif|avif|svg)$/i.test(file)) {
            try {
              const fileStat = await stat(path.join(uploadDir, file));
              mediaMap.set(file, {
                id: file,
                filename: file,
                url: `/uploads/${file}`,
                size: fileStat.size || 0,
                contentType: 'image/jpeg',
                createdAt: fileStat.birthtime || fileStat.mtime || new Date(),
                usedIn: [],
              });
            } catch (e) {}
          }
        }
      }
    } catch (fsErr) {
      console.warn('Could not read uploads dir:', fsErr.message);
    }

    // 4. Cross-check which product uses each image
    products.forEach((p) => {
      const productImages = [
        ...(p.image ? [p.image] : []),
        ...(Array.isArray(p.images) ? p.images : []),
      ];

      productImages.forEach((imgUrl) => {
        if (!imgUrl) return;
        const filename = imgUrl.split('/').pop()?.split('?')[0];
        if (filename && mediaMap.has(filename)) {
          const item = mediaMap.get(filename);
          if (!item.usedIn.some((u) => u.slug === p.slug)) {
            item.usedIn.push({
              name: p.name,
              slug: p.slug,
            });
          }
        }
      });
    });

    const mediaList = Array.from(mediaMap.values()).sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    return NextResponse.json({
      success: true,
      count: mediaList.length,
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
  try {
    const adminCheck = await requireAdmin(request);
    if (adminCheck.error) {
      return NextResponse.json({ message: adminCheck.error }, { status: adminCheck.status });
    }

    const { searchParams } = new URL(request.url);
    let filename = searchParams.get('filename');
    let force = searchParams.get('force') === 'true';

    if (!filename) {
      try {
        const body = await request.json();
        filename = body.filename;
        force = body.force === true;
      } catch (e) {}
    }

    if (!filename) {
      return NextResponse.json({ message: 'ফাইলের নাম (filename) প্রদান করুন' }, { status: 400 });
    }

    await connectToDatabase();

    // Check usage in products unless force is true
    if (!force) {
      const regex = new RegExp(filename, 'i');
      const inUseProduct = await Product.findOne(
        { isDeleted: { $ne: true }, $or: [{ image: regex }, { images: regex }] },
        { name: 1, slug: 1 }
      ).lean();

      if (inUseProduct) {
        return NextResponse.json(
          {
            message: `এই ছবিটি "${inUseProduct.name}" পণ্যে ব্যবহৃত হচ্ছে! পণ্য থেকে ছবিটি সরিয়ে তবেই মুছুন।`,
            inUse: true,
            productName: inUseProduct.name,
          },
          { status: 400 }
        );
      }
    }

    // Delete from MongoDB Media
    await Media.deleteOne({ filename });

    // Delete from public/uploads if exists
    try {
      const filePath = path.join(process.cwd(), 'public', 'uploads', filename);
      if (existsSync(filePath)) {
        await unlink(filePath);
      }
    } catch (fsErr) {
      console.warn('File delete from disk warning:', fsErr.message);
    }

    return NextResponse.json({
      success: true,
      message: 'ছবি সফলভাবে মুছে ফেলা হয়েছে!',
    });
  } catch (err) {
    console.error('Media delete error:', err);
    return NextResponse.json(
      { message: 'ছবি মুছতে ব্যর্থ হয়েছে: ' + err.message },
      { status: 500 }
    );
  }
}
