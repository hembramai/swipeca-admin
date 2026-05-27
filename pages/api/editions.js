// pages/api/editions.js
// This is what your Android app calls to get all news
import clientPromise from '../../lib/mongodb';

export default async function handler(req, res) {
  // Allow Android app to call this API
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const client = await clientPromise;
  const db = client.db('swipeca');
  const collection = db.collection('daily_editions');

  try {
    if (req.method === 'GET') {
      // Android app fetches all published editions
      const editions = await collection
        .find({ published: true })
        .sort({ createdAt: -1 })
        .toArray();

      // Clean up MongoDB _id for Android
      const cleaned = editions.map(({ _id, ...rest }) => ({
        id: _id.toString(),
        ...rest,
      }));

      return res.status(200).json({ success: true, data: cleaned });
    }

    if (req.method === 'POST') {
      // Admin creates a new edition
      const adminKey = req.headers['x-admin-key'];
      if (adminKey !== process.env.ADMIN_SECRET_KEY) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const edition = {
        ...req.body,
        published: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const result = await collection.insertOne(edition);
      return res.status(201).json({ success: true, id: result.insertedId.toString() });
    }

    return res.status(405).json({ success: false, message: 'Method not allowed' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}
