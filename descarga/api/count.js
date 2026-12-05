import { put, list } from '@vercel/blob';

const PATH = 'islapos-downloads.json';

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

async function readCount() {
  try {
    const { blobs } = await list({ prefix: PATH });
    const blob = blobs.find((b) => b.pathname === PATH);
    if (!blob) return { total: 0, days: {} };
    const res = await fetch(blob.url, { cache: 'no-store' });
    if (!res.ok) return { total: 0, days: {} };
    const data = await res.json();
    return { total: Number(data.total || 0), days: data.days || {} };
  } catch {
    return { total: 0, days: {} };
  }
}

async function writeCount(data) {
  await put(PATH, JSON.stringify(data), {
    access: 'public',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json'
  });
}

export default async function handler(req, res) {
  const data = await readCount();
  const today = todayKey();
  if (req.method === 'POST') {
    data.total += 1;
    data.days[today] = Number(data.days[today] || 0) + 1;
    try { await writeCount(data); } catch {}
  }
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ total: data.total, today: Number(data.days[today] || 0) });
}
