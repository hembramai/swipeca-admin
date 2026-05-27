// pages/api/admin/editions.js
// This fetches ALL editions (including drafts) for the admin panel
import clientPromise from '../../../lib/mongodb';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const adminKey = req.headers['x-admin-key'];
  if (adminKey !== process.env.ADMIN_SECRET_KEY) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }

  const client = await clientPromise;
  const db = client.db('swipeca');
  const collection = db.collection('daily_editions');

  try {
    const editions = await collection.find({}).sort({ createdAt: -1 }).toArray();
    const cleaned = editions.map(({ _id, ...rest }) => ({
      id: _id.toString(),
      ...rest,
    }));
    return res.status(200).json({ success: true, data: cleaned });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}
