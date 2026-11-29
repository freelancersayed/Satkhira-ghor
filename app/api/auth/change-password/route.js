import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import User from '@/models/User';
import {
  requireAuth,
  comparePassword,
  hashPassword,
  signToken,
  validatePasswordStrength,
} from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.error) {
      return NextResponse.json({ message: auth.error }, { status: auth.status });
    }

    const { currentPassword, newPassword } = await request.json();
    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { message: 'বর্তমান পাসওয়ার্ড এবং নতুন পাসওয়ার্ড উভয়ই আবশ্যক' },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const user = await User.findById(auth.user.id);
    if (!user) {
      return NextResponse.json({ message: 'ব্যবহারকারী পাওয়া যায়নি' }, { status: 404 });
    }

    const isMatch = await comparePassword(currentPassword, user.password);
    if (!isMatch) {
      return NextResponse.json(
        { message: 'বর্তমান পাসওয়ার্ড সঠিক নয়' },
        { status: 401 }
      );
    }

    const isPrivileged = ['admin', 'manager', 'staff'].includes(user.role);
    const strength = validatePasswordStrength(newPassword, isPrivileged);
    if (!strength.valid) {
      return NextResponse.json({ message: strength.message }, { status: 400 });
    }

    const isSame = await comparePassword(newPassword, user.password);
    if (isSame) {
      return NextResponse.json(
        { message: 'নতুন পাসওয়ার্ড বর্তমান পাসওয়ার্ডের চেয়ে আলাদা হতে হবে' },
        { status: 400 }
      );
    }

    user.password = await hashPassword(newPassword);
    user.mustChangePassword = false;
    user.passwordChangedAt = new Date();
    await user.save();

    const token = signToken({
      id: user._id.toString(),
      name: user.name,
      phone: user.phone,
      email: user.email,
      role: user.role,
    });

    const response = NextResponse.json({
      success: true,
      message: 'পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে!',
      user: {
        id: user._id.toString(),
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
        address: user.address,
        city: user.city,
        mustChangePassword: false,
      },
    });

    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60,
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Change password error:', error);
    return NextResponse.json(
      { message: 'পাসওয়ার্ড পরিবর্তন করা সম্ভব হয়নি: ' + error.message },
      { status: 500 }
    );
  }
}
