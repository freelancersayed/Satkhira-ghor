import {
  generateVAPIDKeys,
  setVapidDetails,
  sendNotification,
} from 'web-push';
import { connectToDatabase } from '@/lib/mongodb';
import SiteContent from '@/models/SiteContent';
import PushSubscription from '@/models/PushSubscription';

const PUSH_CONFIG_KEY = 'pushConfig';
let cachedVapidKeys = null;

/**
 * Resolve VAPID keys from environment variables or persistent SiteContent DB config.
 * Auto-generates and stores VAPID keys once on first run so Vercel deployments work zero-config.
 */
export async function getVapidKeys() {
  const envPublic = (process.env.VAPID_PUBLIC_KEY || '').trim();
  const envPrivate = (process.env.VAPID_PRIVATE_KEY || '').trim();

  if (envPublic && envPrivate) {
    return { publicKey: envPublic, privateKey: envPrivate };
  }

  if (cachedVapidKeys?.publicKey && cachedVapidKeys?.privateKey) {
    return cachedVapidKeys;
  }

  await connectToDatabase();
  const existing = await SiteContent.findOne({ key: PUSH_CONFIG_KEY }).lean();
  if (existing?.data?.publicKey && existing?.data?.privateKey) {
    cachedVapidKeys = {
      publicKey: existing.data.publicKey,
      privateKey: existing.data.privateKey,
    };
    return cachedVapidKeys;
  }

  const generated = generateVAPIDKeys();
  const saved = await SiteContent.findOneAndUpdate(
    { key: PUSH_CONFIG_KEY },
    {
      $setOnInsert: {
        key: PUSH_CONFIG_KEY,
        data: {
          publicKey: generated.publicKey,
          privateKey: generated.privateKey,
        },
      },
    },
    { upsert: true, new: true }
  ).lean();

  cachedVapidKeys = {
    publicKey: saved.data.publicKey,
    privateKey: saved.data.privateKey,
  };
  return cachedVapidKeys;
}

/**
 * Configure web-push client with active VAPID keys and return keys.
 */
async function configureWebPush() {
  const keys = await getVapidKeys();
  setVapidDetails(
    'mailto:satkhiraghor@gmail.com',
    keys.publicKey,
    keys.privateKey
  );
  return keys;
}

/**
 * Send Web Push payload to a list of subscriptions and clean up dead endpoints (404/410).
 */
export async function broadcastPushNotification(payload, subscriptions = null) {
  await connectToDatabase();
  await configureWebPush();

  const targets =
    subscriptions || (await PushSubscription.find({ isActive: true }).lean());

  if (!targets.length) {
    return { sent: 0, failed: 0, removed: 0 };
  }

  const serializedPayload = JSON.stringify(payload);
  let sent = 0;
  let failed = 0;
  let removed = 0;

  await Promise.allSettled(
    targets.map(async (sub) => {
      try {
        await sendNotification(
          {
            endpoint: sub.endpoint,
            keys: sub.keys,
          },
          serializedPayload,
          { TTL: 86400 }
        );
        sent += 1;
      } catch (err) {
        const statusCode = err?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await PushSubscription.deleteOne({ _id: sub._id });
          removed += 1;
        } else {
          failed += 1;
          console.error('Web Push delivery error:', statusCode || err?.message);
        }
      }
    })
  );

  return { sent, failed, removed };
}

/**
 * Send an instant order notification to all subscribed admin devices.
 */
export async function sendNewOrderPushNotification(order) {
  if (!order) return { sent: 0, failed: 0, removed: 0 };

  const orderNumber = order.orderNumber || '';
  const customerName = order.customer?.name || 'গ্রাহক';
  const city = order.customer?.city || '';
  const amount = Number(order.totalAmount || 0);
  const paymentMethod = String(order.paymentMethod || 'cod').toUpperCase();
  const isHold = order.orderStatus === 'hold';

  const title = isHold
    ? `⚠️ সন্দেহজনক অর্ডার #${orderNumber}`
    : `🛍️ নতুন অর্ডার #${orderNumber}!`;

  const locationPart = city ? ` (${city})` : '';
  const body = `${customerName}${locationPart} — ৳${amount} (${paymentMethod})`;

  return broadcastPushNotification({
    title,
    body,
    url: `/admin?tab=orders&order=${encodeURIComponent(orderNumber)}`,
    tag: `order-${orderNumber || Date.now()}`,
    orderNumber,
  });
}
