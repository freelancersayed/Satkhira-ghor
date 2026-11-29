import { connectToDatabase } from '@/lib/mongodb';
import SiteContent from '@/models/SiteContent';
import { DEFAULT_PAGES_DATA } from '@/lib/pagesContentConfig';

export async function getPageContent(pageKey) {
  try {
    await connectToDatabase();
    const doc = await SiteContent.findOne({ key: 'pages' }).lean();
    if (doc && doc.data && doc.data[pageKey]) {
      return {
        ...DEFAULT_PAGES_DATA[pageKey],
        ...doc.data[pageKey],
      };
    }
  } catch (err) {
    console.warn(`Could not load page content for ${pageKey}:`, err.message);
  }
  return DEFAULT_PAGES_DATA[pageKey] || null;
}
