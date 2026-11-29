import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

const JWT_SECRET = process.env.JWT_SECRET || 'satkhira_ghor_super_secret_jwt_key_2026_bd';

export async function hashPassword(password) {
  return await bcrypt.hash(password, 12);
}

const WEAK_PASSWORDS = new Set([
  'admin123',
  'manager123',
  'staff123',
  '123456',
  '12345678',
  'password',
  'password123',
  'satkhira123',
  'qwerty123',
]);

/**
 * Validates password strength. Privileged roles (admin/manager/staff) require
 * at least 10 characters including uppercase, lowercase, digit, and symbol.
 */
export function validatePasswordStrength(password, isPrivileged = false) {
  const pw = String(password || '');
  if (WEAK_PASSWORDS.has(pw.toLowerCase())) {
    return { valid: false, message: 'এই পাসওয়ার্ডটি খুবই দুর্বল এবং অনুমোদিত নয়। অনুগ্রহ করে শক্তিশালী পাসওয়ার্ড দিন।' };
  }
  if (isPrivileged) {
    if (pw.length < 10) {
      return { valid: false, message: 'অ্যাডমিন/স্টাফ পাসওয়ার্ড কমপক্ষে ১০ অক্ষরের হতে হবে।' };
    }
    if (!/[A-Z]/.test(pw) || !/[a-z]/.test(pw) || !/[0-9]/.test(pw) || !/[^A-Za-z0-9]/.test(pw)) {
      return {
        valid: false,
        message: 'অ্যাডমিন পাসওয়ার্ডে বড় হাতের অক্ষর, ছোট হাতের অক্ষর, সংখ্যা এবং বিশেষ চিহ্ন (@#$%!) থাকতে হবে।',
      };
    }
  } else if (pw.length < 8) {
    return { valid: false, message: 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।' };
  }
  return { valid: true };
}

export async function comparePassword(password, hashedPassword) {
  return await bcrypt.compare(password, hashedPassword);
}

export function signToken(payload, expiresIn = '30d') {
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

/**
 * Extracts and verifies the current session user from cookies or Authorization header.
 * Works in Next.js Server Components and Route Handlers.
 */
export async function getSessionUser(request = null) {
  let token = null;

  // 1. Try reading from request Authorization header or Cookie header if request is provided
  if (request) {
    const authHeader = request.headers?.get ? request.headers.get('authorization') : null;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    }

    // Direct cookie extraction from request headers (fastest & 100% reliable across all environments)
    if (!token && request.headers?.get) {
      const cookieHeader = request.headers.get('cookie') || '';
      const match = cookieHeader.match(/(?:^|;\s*)token=([^;]+)/);
      if (match) {
        token = decodeURIComponent(match[1]);
      }
    }

    // Also check NextRequest cookies
    if (!token && request.cookies?.get) {
      const c = request.cookies.get('token');
      if (c) token = typeof c === 'string' ? c : c.value;
    }
  }

  // 2. If not found, try reading from Next.js cookies() helper
  if (!token) {
    try {
      const cookieStore = cookies();
      const tokenCookie = cookieStore.get('token');
      if (tokenCookie) {
        token = tokenCookie.value;
      }
    } catch (e) {
      // Cookies not accessible in some contexts
    }
  }

  if (!token) {
    return null;
  }

  const decoded = verifyToken(token);
  return decoded;
}

export async function requireAuth(request = null) {
  const user = await getSessionUser(request);
  if (!user) {
    return { error: 'অননুমোদিত অ্যাক্সেস, দয়া করে লগইন করুন', status: 401 };
  }
  return { user };
}

export async function requireAdmin(request = null) {
  const user = await getSessionUser(request);
  if (!user || user.role !== 'admin') {
    return { error: 'অ্যাক্সেস অস্বীকৃত: শুধুমাত্র অ্যাডমিনদের জন্য অনুমোদিত', status: 403 };
  }
  return { user };
}

/**
 * RBAC Helper: Allows Admin or Manager roles (Financials, CRM, Fraud metrics, Bulk actions)
 */
export async function requireManagerOrAdmin(request = null) {
  const user = await getSessionUser(request);
  if (!user || !['admin', 'manager'].includes(user.role)) {
    return { error: 'অ্যাক্সেস অস্বীকৃত: শুধুমাত্র অ্যাডমিন বা ম্যানেজারদের জন্য অনুমোদিত', status: 403 };
  }
  return { user };
}

/**
 * RBAC Helper: Allows Staff, Manager, or Admin roles (Order processing, packing, viewing)
 */
export async function requireStaffOrAdmin(request = null) {
  const user = await getSessionUser(request);
  if (!user || !['admin', 'manager', 'staff'].includes(user.role)) {
    return { error: 'অননুমোদিত অ্যাক্সেস: ড্যাশবোর্ডে প্রবেশের অনুমতি নেই', status: 403 };
  }
  return { user };
}

export function hasRole(user, allowedRoles = []) {
  if (!user || !user.role) return false;
  return allowedRoles.includes(user.role);
}

