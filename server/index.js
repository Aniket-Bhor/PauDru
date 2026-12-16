import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import sharp from 'sharp';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const CONTENT_PATH = path.join(DATA_DIR, 'content.json');
const DEFAULT_CONTENT_PATH = path.join(DATA_DIR, 'defaultContent.json');
const ENQUIRIES_PATH = path.join(DATA_DIR, 'enquiries.json');
const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const PORT = Number(process.env.PORT || 3001);
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || '';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const COOKIE_NAME = 'paudru_session';

const sessions = new Map();
const sseClients = new Set();
const enquiryRateLimit = new Map();

await fs.mkdir(DATA_DIR, { recursive: true });
await fs.mkdir(UPLOADS_DIR, { recursive: true });

function deepMergeDefaults(target, defaults) {
  if (Array.isArray(defaults)) {
    return Array.isArray(target) ? target : defaults;
  }
  if (defaults && typeof defaults === 'object') {
    const out = { ...(target && typeof target === 'object' ? target : {}) };
    for (const key of Object.keys(defaults)) {
      if (!(key in out)) {
        out[key] = defaults[key];
      } else if (
        defaults[key] &&
        typeof defaults[key] === 'object' &&
        !Array.isArray(defaults[key])
      ) {
        out[key] = deepMergeDefaults(out[key], defaults[key]);
      }
    }
    return out;
  }
  return target !== undefined ? target : defaults;
}

// Ensure data/content.json exists and has any new schema keys without overwriting saved data
const defRaw = await fs.readFile(DEFAULT_CONTENT_PATH, 'utf-8');
const defJson = JSON.parse(defRaw);
try {
  const existingRaw = await fs.readFile(CONTENT_PATH, 'utf-8');
  const merged = deepMergeDefaults(JSON.parse(existingRaw), defJson);
  await fs.writeFile(CONTENT_PATH, JSON.stringify(merged, null, 2), 'utf-8');
} catch {
  await fs.writeFile(CONTENT_PATH, JSON.stringify(defJson, null, 2), 'utf-8');
}

// Ensure data/enquiries.json exists
try {
  await fs.access(ENQUIRIES_PATH);
} catch {
  await fs.writeFile(ENQUIRIES_PATH, '[]', 'utf-8');
}

async function readContent() {
  const raw = await fs.readFile(CONTENT_PATH, 'utf-8');
  return JSON.parse(raw);
}

async function writeContent(data) {
  await fs.writeFile(CONTENT_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

async function readEnquiries() {
  const raw = await fs.readFile(ENQUIRIES_PATH, 'utf-8');
  return JSON.parse(raw);
}

async function writeEnquiries(list) {
  await fs.writeFile(ENQUIRIES_PATH, JSON.stringify(list, null, 2), 'utf-8');
}

function broadcastReload() {
  for (const res of sseClients) {
    res.write(`data: ${JSON.stringify({ type: 'reload', ts: Date.now() })}\n\n`);
  }
}

function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token || !sessions.has(token)) {
    return res.status(401).json({ error: 'Unauthorized. Please log in.' });
  }
  req.user = sessions.get(token);
  next();
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/x-icon', 'image/vnd.microsoft.icon'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, and WebP images are allowed.'));
    }
  },
});

const app = express();
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());

app.use('/uploads', express.static(UPLOADS_DIR));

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
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);
  sseClients.add(res);
  req.on('close', () => sseClients.delete(res));
});

app.get('/api/auth/me', (req, res) => {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token || !sessions.has(token)) {
    return res.status(401).json({ authenticated: false });
  }
  res.json({ authenticated: true, email: sessions.get(token).email });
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

  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, { email: ADMIN_EMAIL, createdAt: Date.now() });

  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.json({ ok: true, email: ADMIN_EMAIL });
});

app.post('/api/auth/logout', (req, res) => {
  const token = req.cookies?.[COOKIE_NAME];
  if (token) sessions.delete(token);
  res.clearCookie(COOKIE_NAME, { path: '/' });
  res.json({ ok: true });
});

// Save full content or specific key (protected)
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
      'sectionOrder',
      'settings',
      'navbar',
      'hero',
      'services',
      'portfolio',
      'reviews',
      'stats',
      'cta',
      'footer',
      'theme',
      'effects',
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
    const defFile = await fs.readFile(DEFAULT_CONTENT_PATH, 'utf-8');
    const defContent = JSON.parse(defFile);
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

// Public Contact Enquiry submission with validation + basic spam protection
app.post('/api/enquiries', async (req, res) => {
  try {
    const { name, email, phone, message, website, elapsedMs } = req.body || {};

    // Honeypot & fast-bot check
    if (typeof website === 'string' && website.trim().length > 0) {
      return res.status(400).json({ error: 'Invalid submission.' });
    }
    if (typeof elapsedMs === 'number' && elapsedMs < 1200) {
      return res.status(400).json({ error: 'Please take a moment before submitting.' });
    }

    // Simple IP rate limit (max 5 per minute)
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

    if (cleanName.length < 2) {
      return res.status(400).json({ error: 'Please enter your name.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (cleanPhone.length < 6) {
      return res.status(400).json({ error: 'Please enter a valid phone number.' });
    }
    if (cleanMsg.length < 5) {
      return res.status(400).json({ error: 'Please enter a short message.' });
    }

    const enquiries = await readEnquiries();
    const entry = {
      id: crypto.randomUUID(),
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      message: cleanMsg,
      read: false,
      createdAt: new Date().toISOString(),
    };
    enquiries.unshift(entry);
    await writeEnquiries(enquiries);

    res.status(201).json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Could not submit enquiry.' });
  }
});

// Admin Enquiries endpoints (protected)
app.get('/api/enquiries', requireAuth, async (_req, res) => {
  try {
    const enquiries = await readEnquiries();
    res.json(enquiries);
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
    const next = enquiries.filter((e) => e.id !== req.params.id);
    await writeEnquiries(next);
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
      const filename = `img-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.webp`;
      const outPath = path.join(UPLOADS_DIR, filename);
      await sharp(req.file.buffer).rotate().webp({ quality: 86 }).toFile(outPath);
      res.json({ ok: true, url: `/uploads/${filename}` });
    } catch {
      res.status(500).json({ error: 'Failed to process image.' });
    }
  });
});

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
