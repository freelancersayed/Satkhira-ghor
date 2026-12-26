// ─────────────────────────────────────────────────────────────
// Satkhira Ghor Centralized Delivery & Customer Care Config
// Single Source of Truth for Store, Checkout, Drawer & Halum Mama
// ─────────────────────────────────────────────────────────────

export const deliveryConfig = {
  // Free delivery offer toggle & threshold in BDT
  freeDeliveryEnabled: true,
  freeDeliveryThreshold: 1499,

  // Automated Weight & Zone Courier Pricing (Steadfast Rate Structure)
  autoCourierPricingEnabled: true,
  insideSatkhira: 70, // Base rate up to 1kg inside Satkhira
  outsideSatkhira: 135, // Base rate up to 1kg outside Satkhira
  extraKgCharge: 20, // +৳20 per additional kg above 1kg
  codFeeEnabled: true, // Add 1% COD charge on COD orders
  codFeePercent: 1,

  // Backwards compatibility aliases
  insideDhaka: 70,
  outsideDhaka: 135,
  subDhaka: 105,

  // Support & Contact
  supportPhone: '01320-761176',
  supportPhoneRaw: '01320761176',
  supportWhatsApp: 'https://wa.me/8801320761176',
  supportEmail: 'satkhiraghor@gmail.com',

  // Mobile Banking Payment Numbers (bKash & Nagad)
  bkashNumber: '01320-761176',
  bkashNumberRaw: '01320761176',
  bkashType: 'Send Money (Personal)',
  nagadNumber: '01320-761176',
  nagadNumberRaw: '01320761176',
  nagadType: 'Send Money (Personal)',

  // Upsell trigger limits
  upsellNearThresholdMin: 1100, // Starts nudging when cart is >= 1100
};

/**
 * Calculates delivery fee based on subtotal and location
 */
export function calculateDeliveryFee(subtotal, location = 'satkhira') {
  if (subtotal <= 0) return 0;
  if (subtotal >= deliveryConfig.freeDeliveryThreshold) return 0;
  const isInside =
    location === 'satkhira' ||
    location === 'inside' ||
    location === 'সাতক্ষীরা' ||
    location === 'সাতক্ষীরার ভেতরে' ||
    location === 'dhaka';
  return isInside
    ? deliveryConfig.insideSatkhira
    : deliveryConfig.outsideSatkhira;
}

/**
 * Returns remaining amount needed for free delivery
 */
export function getRemainingForFreeDelivery(subtotal) {
  if (subtotal >= deliveryConfig.freeDeliveryThreshold) return 0;
  return Math.max(0, deliveryConfig.freeDeliveryThreshold - subtotal);
}

/**
 * Merges dynamic settings from database (SiteContent) with hardcoded deliveryConfig fallbacks.
 * Ensures consistent values across checkout, cart, header, footer and AI agent.
 */
export function getMergedDeliveryConfig(dynamicSettings = {}) {
  if (!dynamicSettings || typeof dynamicSettings !== 'object') {
    return deliveryConfig;
  }

  const freeEnabled =
    dynamicSettings.freeDeliveryEnabled !== undefined
      ? Boolean(dynamicSettings.freeDeliveryEnabled)
      : deliveryConfig.freeDeliveryEnabled !== false;

  const freeThreshold =
    dynamicSettings.freeDeliveryThreshold !== undefined && dynamicSettings.freeDeliveryThreshold !== ''
      ? Number(dynamicSettings.freeDeliveryThreshold)
      : deliveryConfig.freeDeliveryThreshold;

  const inside =
    dynamicSettings.insideSatkhiraCharge !== undefined && dynamicSettings.insideSatkhiraCharge !== ''
      ? Number(dynamicSettings.insideSatkhiraCharge)
      : deliveryConfig.insideSatkhira;

  const outside =
    dynamicSettings.outsideSatkhiraCharge !== undefined && dynamicSettings.outsideSatkhiraCharge !== ''
      ? Number(dynamicSettings.outsideSatkhiraCharge)
      : deliveryConfig.outsideSatkhira;

  const autoCourierPricingEnabled =
    dynamicSettings.autoCourierPricingEnabled !== undefined
      ? Boolean(dynamicSettings.autoCourierPricingEnabled)
      : deliveryConfig.autoCourierPricingEnabled !== false;

  const extraKgCharge =
    dynamicSettings.extraKgCharge !== undefined && dynamicSettings.extraKgCharge !== ''
      ? Number(dynamicSettings.extraKgCharge)
      : deliveryConfig.extraKgCharge;

  const codFeeEnabled =
    dynamicSettings.codFeeEnabled !== undefined
      ? Boolean(dynamicSettings.codFeeEnabled)
      : deliveryConfig.codFeeEnabled !== false;

  const codFeePercent =
    dynamicSettings.codFeePercent !== undefined && dynamicSettings.codFeePercent !== ''
      ? Number(dynamicSettings.codFeePercent)
      : deliveryConfig.codFeePercent;

  const phone = dynamicSettings.helpline || deliveryConfig.supportPhone;
  const rawPhone =
    (phone || '')
      .replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d))
      .replace(/[^\d+]/g, '') || deliveryConfig.supportPhoneRaw;

  let wa = dynamicSettings.whatsapp || deliveryConfig.supportWhatsApp;
  if (wa && !wa.startsWith('http')) {
    const waDigits = wa
      .replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d))
      .replace(/[^\d]/g, '');
    const cleanWa = waDigits.startsWith('88') ? waDigits : `88${waDigits}`;
    wa = `https://wa.me/${cleanWa}`;
  }

  const email = dynamicSettings.email || deliveryConfig.supportEmail;
  const bkash = dynamicSettings.bkashNumber || deliveryConfig.bkashNumber;
  const bkashRaw =
    (bkash || '')
      .replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d))
      .replace(/[^\d]/g, '') || deliveryConfig.bkashNumberRaw;
  const bkashType = dynamicSettings.bkashType || deliveryConfig.bkashType;

  const nagad = dynamicSettings.nagadNumber || deliveryConfig.nagadNumber;
  const nagadRaw =
    (nagad || '')
      .replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d))
      .replace(/[^\d]/g, '') || deliveryConfig.nagadNumberRaw;
  const nagadType = dynamicSettings.nagadType || deliveryConfig.nagadType;

  return {
    ...deliveryConfig,
    freeDeliveryEnabled: freeEnabled,
    freeDeliveryThreshold: isNaN(freeThreshold) ? 1499 : freeThreshold,
    insideSatkhira: isNaN(inside) ? 70 : inside,
    outsideSatkhira: isNaN(outside) ? 135 : outside,
    autoCourierPricingEnabled,
    extraKgCharge: isNaN(extraKgCharge) || extraKgCharge < 0 ? 20 : extraKgCharge,
    codFeeEnabled,
    codFeePercent: isNaN(codFeePercent) || codFeePercent < 0 ? 1 : codFeePercent,
    supportPhone: phone,
    supportPhoneRaw: rawPhone,
    supportWhatsApp: wa,
    supportEmail: email,
    bkashNumber: bkash,
    bkashNumberRaw: bkashRaw,
    bkashType: bkashType,
    nagadNumber: nagad,
    nagadNumberRaw: nagadRaw,
    nagadType: nagadType,
    rocketNumber: dynamicSettings.rocketNumber || '',
    storeAddress: dynamicSettings.storeAddress || 'শ্যামনগর রোড, সাতক্ষীরা সদর',
    supportTime: dynamicSettings.supportTime || 'সকাল ৯:০০ - রাত ১০:০০',
    facebookUrl: dynamicSettings.facebookUrl || 'https://facebook.com',
    youtubeUrl: dynamicSettings.youtubeUrl || 'https://youtube.com',
    topNotice: dynamicSettings.topNotice || '',
  };
}

/**
 * Parses Bengali/English weight or unit strings (e.g. "৫০০ গ্রাম", "1 kg", "5 লিটার") into kg.
 * Defaults safely to 0.5 kg when no unit/weight is recognizable.
 */
export function parseWeightToKg(weightStr = '', unitStr = '') {
  const toEnDigits = (s) =>
    String(s || '').replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));

  const candidates = [toEnDigits(weightStr), toEnDigits(unitStr)].filter(Boolean);

  for (const raw of candidates) {
    const s = raw.toLowerCase();
    // Match kg or কেজি or liter/লিটার (liquid ~ 1kg/L)
    const kgMatch = s.match(/(\d+(?:\.\d+)?)\s*(kg|kgs|kilogram|কেজি|l|ltr|liter|litre|লিটার)\b/i) ||
      s.match(/(\d+(?:\.\d+)?)\s*(কেজি|লিটার)/);
    if (kgMatch) {
      const val = parseFloat(kgMatch[1]);
      if (!isNaN(val) && val > 0) return val;
    }

    // Match gram / gm / গ্রাম / ml / মিলি
    const gmMatch = s.match(/(\d+(?:\.\d+)?)\s*(g|gm|gms|gram|grams|ml|গ্রাম|মিলি)\b/i) ||
      s.match(/(\d+(?:\.\d+)?)\s*(গ্রাম|মিলি)/);
    if (gmMatch) {
      const val = parseFloat(gmMatch[1]);
      if (!isNaN(val) && val > 0) return val / 1000;
    }
  }

  return 0.5;
}

/**
 * Calculates total parcel weight in kg across cart/order items.
 */
export function calculateCartWeightKg(items = []) {
  if (!Array.isArray(items) || items.length === 0) return 0;
  const total = items.reduce((sum, item) => {
    const unitKg = parseWeightToKg(item?.weight, item?.unit);
    const qty = Math.max(1, Number(item?.quantity || 1));
    return sum + unitKg * qty;
  }, 0);
  return Math.round(total * 1000) / 1000;
}

/**
 * Universal Cart and Order Totals Calculator
 * Single authoritative source of truth for CartDrawer, Checkout and Orders
 */
export function calculateOrderTotals({
  subtotal = 0,
  items = [],
  district = 'সাতক্ষীরা',
  city = 'সাতক্ষীরা',
  discount = 0,
  paymentMethod = 'cod',
  settings = null,
} = {}) {
  const config = getMergedDeliveryConfig(settings);
  const freeEnabled = config.freeDeliveryEnabled !== false;
  const isFreeDelivery =
    freeEnabled && subtotal >= config.freeDeliveryThreshold && subtotal > 0;
  const isInside =
    (district && String(district).includes('সাতক্ষীরা')) ||
    city === 'সাতক্ষীরা' ||
    city === 'সাতক্ষীরার ভেতরে' ||
    String(city).toLowerCase().includes('satkhira');

  const totalWeightKg = calculateCartWeightKg(items);
  const extraKgs =
    config.autoCourierPricingEnabled && totalWeightKg > 1
      ? Math.max(0, Math.ceil(totalWeightKg - 0.0001) - 1)
      : 0;
  const weightSurcharge = config.autoCourierPricingEnabled
    ? extraKgs * config.extraKgCharge
    : 0;

  const insideFullCharge = config.insideSatkhira + weightSurcharge;
  const outsideFullCharge = config.outsideSatkhira + weightSurcharge;

  const deliveryCharge = isFreeDelivery
    ? 0
    : isInside
      ? insideFullCharge
      : outsideFullCharge;

  const netSubtotal = Math.max(0, subtotal - discount);
  const codCharge =
    paymentMethod === 'cod' && config.codFeeEnabled && netSubtotal > 0
      ? Math.round(((netSubtotal + deliveryCharge) * config.codFeePercent) / 100)
      : 0;

  const remainingForFree = freeEnabled
    ? Math.max(0, config.freeDeliveryThreshold - subtotal)
    : 0;
  const total = Math.max(0, netSubtotal + deliveryCharge + codCharge);

  return {
    subtotal,
    discount,
    deliveryCharge,
    codCharge,
    codFeeEnabled: config.codFeeEnabled,
    codFeePercent: config.codFeePercent,
    autoCourierPricingEnabled: config.autoCourierPricingEnabled,
    totalWeightKg,
    extraKgs,
    weightSurcharge,
    extraKgCharge: config.extraKgCharge,
    total,
    freeDeliveryEnabled: freeEnabled,
    isFreeDelivery,
    isInsideSatkhira: isInside,
    remainingForFree,
    freeDeliveryThreshold: config.freeDeliveryThreshold,
    insideCharge: insideFullCharge,
    outsideCharge: outsideFullCharge,
    baseInsideCharge: config.insideSatkhira,
    baseOutsideCharge: config.outsideSatkhira,
  };
}



