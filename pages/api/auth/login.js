// pages/api/auth/login.js
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const { password } = req.body;

  if (password === process.env.ADMIN_PASSWORD) {
    return res.status(200).json({
      success: true,
      adminKey: process.env.ADMIN_SECRET_KEY,
    });
  }

  return res.status(401).json({ success: false, message: 'Wrong password' });
}
