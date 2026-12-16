import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DEFAULT_CONTENT_PATH = path.join(ROOT_DIR, 'data', 'defaultContent.json');

const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = IS_VERCEL ? '/tmp/paudru-data' : path.join(ROOT_DIR, 'data');
const UPLOADS_DIR = IS_VERCEL ? '/tmp/paudru-uploads' : path.join(ROOT_DIR, 'uploads');
const CONTENT_PATH = path.join(DATA_DIR, 'content.json');
const ENQUIRIES_PATH = path.join(DATA_DIR, 'enquiries.json');

const KV_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const KV_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
const HAS_KV = Boolean(KV_URL && KV_TOKEN);
const BLOB_TOKEN = process.env.BLOB_READ_WRITE_TOKEN || '';

export { UPLOADS_DIR, IS_VERCEL };

function deepMergeDefaults(target, defaults) {
  if (Array.isArray(defaults)) return Array.isArray(target) ? target : defaults;
  if (defaults && typeof defaults === 'object') {
    const out = { ...(target && typeof target === 'object' ? target : {}) };
    for (const key of Object.keys(defaults)) {
      if (!(key in out)) out[key] = defaults[key];
      else if (defaults[key] && typeof defaults[key] === 'object' && !Array.isArray(defaults[key])) {
        out[key] = deepMergeDefaults(out[key], defaults[key]);
      }
    }
    return out;
  }
  return target !== undefined ? target : defaults;
}

export async function getDefaultContent() {
  const raw = await fs.readFile(DEFAULT_CONTENT_PATH, 'utf-8');
  return JSON.parse(raw);
}

async function kvCommand(args) {
  const res = await fetch(KV_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${KV_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error('KV storage error');
  const data = await res.json();
  return data.result;
}

async function ensureLocalFiles() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  const defJson = await getDefaultContent();
  try {
    const raw = await fs.readFile(CONTENT_PATH, 'utf-8');
    const merged = deepMergeDefaults(JSON.parse(raw), defJson);
    await fs.writeFile(CONTENT_PATH, JSON.stringify(merged, null, 2), 'utf-8');
  } catch {
    await fs.writeFile(CONTENT_PATH, JSON.stringify(defJson, null, 2), 'utf-8');
  }
  try {
    await fs.access(ENQUIRIES_PATH);
  } catch {
    await fs.writeFile(ENQUIRIES_PATH, '[]', 'utf-8');
  }
}

export async function readContent() {
  const defJson = await getDefaultContent();
  if (HAS_KV) {
    const raw = await kvCommand(['GET', 'paudru:content']);
    if (!raw) {
      await kvCommand(['SET', 'paudru:content', JSON.stringify(defJson)]);
      return defJson;
    }
    return deepMergeDefaults(JSON.parse(raw), defJson);
  }
  await ensureLocalFiles();
  const raw = await fs.readFile(CONTENT_PATH, 'utf-8');
  return JSON.parse(raw);
}

export async function writeContent(data) {
  if (HAS_KV) {
    await kvCommand(['SET', 'paudru:content', JSON.stringify(data)]);
    return;
  }
  await ensureLocalFiles();
  await fs.writeFile(CONTENT_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

export async function readEnquiries() {
  if (HAS_KV) {
    const raw = await kvCommand(['GET', 'paudru:enquiries']);
    return raw ? JSON.parse(raw) : [];
  }
  await ensureLocalFiles();
  const raw = await fs.readFile(ENQUIRIES_PATH, 'utf-8');
  return JSON.parse(raw);
}

export async function writeEnquiries(list) {
  if (HAS_KV) {
    await kvCommand(['SET', 'paudru:enquiries', JSON.stringify(list)]);
    return;
  }
  await ensureLocalFiles();
  await fs.writeFile(ENQUIRIES_PATH, JSON.stringify(list, null, 2), 'utf-8');
}

export async function saveUploadedWebp(webpBuffer) {
  const filename = `img-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.webp`;

  if (BLOB_TOKEN) {
    const res = await fetch(`https://blob.vercel-storage.com/${filename}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${BLOB_TOKEN}`,
        'Content-Type': 'image/webp',
        'x-api-version': '7',
      },
      body: webpBuffer,
    });
    if (!res.ok) throw new Error('Blob upload failed');
    const data = await res.json();
    return data.url;
  }

  if (IS_VERCEL) {
    return `data:image/webp;base64,${webpBuffer.toString('base64')}`;
  }

  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOADS_DIR, filename), webpBuffer);
  return `/uploads/${filename}`;
}
