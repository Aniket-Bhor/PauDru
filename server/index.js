import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import sharp from 'sharp';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  UPLOADS_DIR,
  IS_VERCEL,
  getDefaultContent,
  readContent,
  writeContent,
  readEnquiries,
  writeEnquiries,
  saveUploadedWebp,
} from './storage.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const PORT = Number(process.env.PORT || 3001);
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || '';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const SESSION_SECRET = process.env.SESSION_SECRET || ADMIN_PASSWORD || 'paudru-fallback-secret';
const COOKIE_NAME = 'paudru_session';

const sseClients = new Set();
const enquiryRateLimit = new Map();

function signSession(email) {
  const payload = Buffer.from(
    JSON.stringify({ email, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySession(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8'));
    if (!data.exp || Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

function broadcastReload() {
  for (const res of sseClients) {
    res.write(`data: ${JSON.stringify({ type: 'reload', ts: Date.now() })}\n\n`);
  }
}

function requireAuth(req, res, next) {
  const session = verifySession(req.cookies?.[COOKIE_NAME]);
  if (!session) {
    return res.status(401).json({ error: 'Unauthorized. Please log in.' });
  }
  req.user = session;
  next();
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/x-icon', 'image/vnd.microsoft.icon'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPG, PNG, and WebP images are allowed.'));
  },
});

const app = express();
app.use(express.json({ limit: '4mb' }));
app.use(cookieParser());

if (!IS_VERCEL) {
  app.use('/uploads', express.static(UPLOADS_DIR));
}

app.get('/api/content', async (_req, res) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const content = await readContent();
    res.json(content);
  } catch {
    res.status(500).json({ error: 'Failed to load content.' });
  }
});

app.get('/api/events', (req, res) => {
  if (IS_VERCEL) {
    return res.status(204).end();
  }
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);
  sseClients.add(res);
  req.on('close', () => sseClients.delete(res));
});

app.get('/api/auth/me', (req, res) => {
  const session = verifySession(req.cookies?.[COOKIE_NAME]);
  if (!session) return res.status(401).json({ authenticated: false });
  res.json({ authenticated: true, email: session.email });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (
    !ADMIN_EMAIL ||
    !ADMIN_PASSWORD ||
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    email.trim().toLowerCase() !== ADMIN_EMAIL.trim().toLowerCase() ||
    password !== ADMIN_PASSWORD
  ) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = signSession(ADMIN_EMAIL);
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' || IS_VERCEL,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.json({ ok: true, email: ADMIN_EMAIL });
});

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie(COOKIE_NAME, { path: '/' });
  res.json({ ok: true });
});

app.put('/api/content', requireAuth, async (req, res) => {
  try {
    const payload = req.body;
    if (!payload || typeof payload !== 'object') {
      return res.status(400).json({ error: 'Invalid content payload.' });
    }
    await writeContent(payload);
    broadcastReload();
    res.json({ ok: true, data: payload });
  } catch {
    res.status(500).json({ error: 'Failed to save changes.' });
  }
});

app.put('/api/content/:section', requireAuth, async (req, res) => {
  try {
    const { section } = req.params;
    const allowedSections = [
      'sectionOrder', 'settings', 'navbar', 'hero', 'services',
      'portfolio', 'reviews', 'stats', 'cta', 'footer', 'theme', 'effects',
    ];
    if (!allowedSections.includes(section)) {
      return res.status(400).json({ error: 'Invalid section.' });
    }
    const current = await readContent();
    current[section] = req.body;
    await writeContent(current);
    broadcastReload();
    res.json({ ok: true, data: current[section] });
  } catch {
    res.status(500).json({ error: 'Failed to save changes.' });
  }
});

app.post('/api/content/:section/reset', requireAuth, async (req, res) => {
  try {
    const { section } = req.params;
    const defContent = await getDefaultContent();
    if (!(section in defContent)) {
      return res.status(400).json({ error: 'Invalid section.' });
    }
    const current = await readContent();
    current[section] = defContent[section];
    await writeContent(current);
    broadcastReload();
    res.json({ ok: true, data: current[section] });
  } catch {
    res.status(500).json({ error: 'Failed to reset section.' });
  }
});

app.post('/api/enquiries', async (req, res) => {
  try {
    const { name, email, phone, message, website, elapsedMs } = req.body || {};
    if (typeof website === 'string' && website.trim().length > 0) {
      return res.status(400).json({ error: 'Invalid submission.' });
    }
    if (typeof elapsedMs === 'number' && elapsedMs < 1200) {
      return res.status(400).json({ error: 'Please take a moment before submitting.' });
    }

    const ip = req.ip || 'unknown';
    const now = Date.now();
    const recent = (enquiryRateLimit.get(ip) || []).filter((t) => now - t < 60000);
    if (recent.length >= 5) {
      return res.status(429).json({ error: 'Too many requests. Please wait a minute.' });
    }
    recent.push(now);
    enquiryRateLimit.set(ip, recent);

    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim() : '';
    const cleanPhone = typeof phone === 'string' ? phone.trim() : '';
    const cleanMsg = typeof message === 'string' ? message.trim() : '';

    if (cleanName.length < 2) return res.status(400).json({ error: 'Please enter your name.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return res.status(400).json({ error: 'Please enter a valid email address.' });
    if (cleanPhone.length < 6) return res.status(400).json({ error: 'Please enter a valid phone number.' });
    if (cleanMsg.length < 5) return res.status(400).json({ error: 'Please enter a short message.' });

    const enquiries = await readEnquiries();
    enquiries.unshift({
      id: crypto.randomUUID(),
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      message: cleanMsg,
      read: false,
      createdAt: new Date().toISOString(),
    });
    await writeEnquiries(enquiries);
    res.status(201).json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Could not submit enquiry.' });
  }
});

app.get('/api/enquiries', requireAuth, async (_req, res) => {
  try {
    res.json(await readEnquiries());
  } catch {
    res.status(500).json({ error: 'Failed to load enquiries.' });
  }
});

app.patch('/api/enquiries/:id', requireAuth, async (req, res) => {
  try {
    const enquiries = await readEnquiries();
    const item = enquiries.find((e) => e.id === req.params.id);
    if (!item) return res.status(404).json({ error: 'Enquiry not found.' });
    item.read = Boolean(req.body?.read);
    await writeEnquiries(enquiries);
    res.json({ ok: true, item });
  } catch {
    res.status(500).json({ error: 'Failed to update enquiry.' });
  }
});

app.delete('/api/enquiries/:id', requireAuth, async (req, res) => {
  try {
    const enquiries = await readEnquiries();
    await writeEnquiries(enquiries.filter((e) => e.id !== req.params.id));
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete enquiry.' });
  }
});

app.post('/api/upload', requireAuth, (req, res) => {
  upload.single('image')(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message || 'Upload failed.' });
    if (!req.file) return res.status(400).json({ error: 'No image file provided.' });
    try {
      const webpBuffer = await sharp(req.file.buffer)
        .rotate()
        .resize({ width: 1600, withoutEnlargement: true })
        .webp({ quality: 84 })
        .toBuffer();
      const url = await saveUploadedWebp(webpBuffer);
      res.json({ ok: true, url });
    } catch {
      res.status(500).json({ error: 'Failed to process image.' });
    }
  });
});

if (!IS_VERCEL) {
  try {
    await fs.access(DIST_DIR);
    app.use(express.static(DIST_DIR));
    app.get('/admin', (_req, res) => res.sendFile(path.join(DIST_DIR, 'admin.html')));
    app.get('/', (_req, res) => res.sendFile(path.join(DIST_DIR, 'index.html')));
  } catch {
    // Dev mode uses Vite dev server
  }

  app.listen(PORT, () => {
    console.log(`PauDru API server listening on http://localhost:${PORT}`);
  });
}

export default app;
