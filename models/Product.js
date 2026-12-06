import mongoose from 'mongoose';

const ProductSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'পণ্যের নাম প্রদান করুন'],
      trim: true,
    },
    nameEn: {
      type: String,
      default: '',
    },
    slug: {
      type: String,
      required: [true, 'পণ্যের স্লাগ প্রদান করুন'],
      unique: true,
      trim: true,
      lowercase: true,
    },
    category: {
      type: String,
      required: [true, 'ক্যাটাগরি সিলেক্ট করুন'],
      trim: true,
    },
    categoryName: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'পণ্যের মূল্য প্রদান করুন'],
      min: [0, 'মূল্য ০ বা তার বেশি হতে হবে'],
    },
    originalPrice: {
      type: Number,
      default: null,
    },
    unit: {
      type: String,
      default: '১ কেজি (1 kg)',
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    stock: {
      type: Number,
      required: [true, 'স্টক সংখ্যা প্রদান করুন'],
      default: 10,
      min: 0,
    },
    sku: {
      type: String,
      default: '',
      trim: true,
    },
    costPrice: {
      type: Number,
      default: null,
      min: [0, 'ক্রয়মূল্য ০ বা তার বেশি হতে হবে'],
    },
    weight: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ['active', 'draft'],
      default: 'active',
    },
    seoTitle: {
      type: String,
      default: '',
      trim: true,
    },
    seoDescription: {
      type: String,
      default: '',
      trim: true,
    },
    imageAlt: {
      type: String,
      default: '',
      trim: true,
    },
    badge: {
      type: String,
      default: '',
    },
    badgeType: {
      type: String,
      enum: ['forest', 'honey', 'ochre'],
      default: 'forest',
    },
    labCertificate: {
      type: String,
      default: '',
      trim: true,
    },
    image: {
      type: String,
      required: [true, 'পণ্যের প্রধান ছবির লিংক প্রদান করুন'],
    },
    images: {
      type: [String],
      default: [],
    },
    shortDescription: {
      type: String,
      default: '',
    },
    description: {
      type: String,
      default: '',
    },
    origin: {
      type: String,
      default: 'সুন্দরবন ও সাতক্ষীরা',
    },
    harvestDate: {
      type: String,
      default: '',
    },
    benefits: {
      type: [String],
      default: [],
    },
    nutritionalInfo: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    packaging: {
      type: String,
      default: 'ফুড-গ্রেড এয়ারটাইট জার',
      trim: true,
    },
    purityGuarantee: {
      type: String,
      default: '১০০% প্রাকৃতিক ও খাঁটি',
      trim: true,
    },
    paymentTerms: {
      type: String,
      default: 'ক্যাশ অন ডেলিভারি',
      trim: true,
    },
    storageTips: {
      type: String,
      default: 'আর্দ্রতামুক্ত ও শীতল স্থানে বায়ুরোধী পাত্রে সংরক্ষণ করুন। সরাসরি সূর্যালোক ও অতিরিক্ত তাপ থেকে দূরে রাখুন।',
    },
    specialFeatures: {
      type: [String],
      default: [],
    },
    deliveryTimeline: {
      type: String,
      default: 'ঢাকা সিটির ভেতর ২৪-৪৮ ঘণ্টা, সারাদেশে ২-৩ কার্যদিবস',
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    displayOrder: {
      type: Number,
      default: 100000,
      index: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    // Multi-attribute variation matrix (Size, Color, Weight, SKU, discrete pricing, stock)
    hasVariations: {
      type: Boolean,
      default: false,
    },
    variations: [
      {
        sku: {
          type: String,
          default: '',
          trim: true,
        },
        size: {
          type: String,
          default: '',
          trim: true,
        },
        color: {
          type: String,
          default: '',
          trim: true,
        },
        weight: {
          type: String,
          default: '',
          trim: true,
        },
        price: {
          type: Number,
          required: true,
          default: 0,
        },
        originalPrice: {
          type: Number,
          default: null,
        },
        stock: {
          type: Number,
          default: 0,
        },
        image: {
          type: String,
          default: '',
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

ProductSchema.index({ isDeleted: 1, displayOrder: 1, createdAt: -1 });
ProductSchema.index({ isDeleted: 1, createdAt: -1 });
ProductSchema.index({ isDeleted: 1, category: 1 });

if (mongoose.models && mongoose.models.Product) {
  delete mongoose.models.Product;
}

export default mongoose.model('Product', ProductSchema);
