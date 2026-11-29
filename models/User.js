import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'নাম প্রদান করুন'],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'মোবাইল নম্বর প্রদান করুন'],
      unique: true,
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    password: {
      type: String,
      required: [true, 'পাসওয়ার্ড প্রদান করুন'],
      minlength: [6, 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে'],
    },
    role: {
      type: String,
      enum: ['user', 'staff', 'manager', 'admin'],
      default: 'user',
    },
    address: {
      type: String,
      default: '',
    },
    city: {
      type: String,
      default: '',
    },
    mustChangePassword: {
      type: Boolean,
      default: false,
    },
    passwordChangedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Ensure hot-reload picks up new schema fields like mustChangePassword
if (mongoose.models.User && !mongoose.models.User.schema.path('mustChangePassword')) {
  delete mongoose.models.User;
}

export default mongoose.models.User || mongoose.model('User', UserSchema);
