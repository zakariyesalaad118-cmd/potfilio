import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import dns from 'dns/promises';
import net from 'net';
import dotenv from 'dotenv';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { initializeApp as initAdminApp, getApps as getAdminApps } from 'firebase-admin/app';
import { getAuth as getAdminAuth, DecodedIdToken } from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_EMAIL = 'zakariyesalaad118@gmail.com';
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

if (!getAdminApps().length) {
  initAdminApp({
    projectId: firebaseConfig.projectId,
  });
}

const adminAuth = getAdminAuth();

interface AuthenticatedRequest extends Request {
  adminUser?: DecodedIdToken;
}

const requireAdminAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const token = authHeader.slice('Bearer '.length).trim();
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.email_verified || decoded.email !== ADMIN_EMAIL) {
      return res.status(403).json({ error: 'Authorized administrator access required' });
    }
    req.adminUser = decoded;
    next();
  } catch (err) {
    console.error('Token verification failed:', err);
    return res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
};

// SSRF protection helpers
function isPrivateOrLoopbackIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    const [a, b] = parts;
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const normalized = ip.toLowerCase();
    if (normalized === '::1' || normalized === '::') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
    if (normalized.startsWith('fe80:')) return true;
    if (normalized.startsWith('::ffff:')) {
      const mapped = normalized.replace('::ffff:', '');
      return isPrivateOrLoopbackIp(mapped);
    }
    return false;
  }
  return true;
}

async function validatePublicHttpUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid URL format');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS protocols are permitted');
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname === 'metadata.google.internal'
  ) {
    throw new Error('Local and internal hostnames are blocked');
  }

  if (net.isIP(hostname) && isPrivateOrLoopbackIp(hostname)) {
    throw new Error('Private or loopback IP addresses are blocked');
  }

  try {
    const records = await dns.lookup(hostname, { all: true });
    if (!records.length) {
      throw new Error('DNS resolution returned no addresses');
    }
    for (const record of records) {
      if (isPrivateOrLoopbackIp(record.address)) {
        throw new Error('Resolved IP address belongs to a restricted network range');
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('restricted')) {
      throw err;
    }
    throw new Error(`DNS lookup failed for ${hostname}`);
  }

  return parsed;
}

export interface MonitorCheckOutput {
  url: string;
  status: 'ONLINE' | 'OFFLINE' | 'UNKNOWN';
  statusCode: number;
  responseTimeMs: number;
  errorMessage: string;
  checkedAt: string;
  isDemo: false;
}

async function performLiveUrlCheck(rawUrl: string): Promise<MonitorCheckOutput> {
  const checkedAt = new Date().toISOString();
  let validatedUrl: URL;
  try {
    validatedUrl = await validatePublicHttpUrl(rawUrl);
  } catch (err) {
    return {
      url: rawUrl,
      status: 'UNKNOWN',
      statusCode: 0,
      responseTimeMs: 0,
      errorMessage: err instanceof Error ? err.message : 'URL validation failed',
      checkedAt,
      isDemo: false,
    };
  }

  const start = performance.now();
  try {
    const response = await fetch(validatedUrl.toString(), {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(10000),
      headers: {
        'User-Agent': 'MyDigitalHub-Monitor/1.0',
        Accept: 'text/html,application/json,*/*;q=0.8',
      },
    });
    const elapsed = Math.max(1, Math.round(performance.now() - start));
    const isOnline = response.status >= 200 && response.status < 500;
    return {
      url: rawUrl,
      status: isOnline ? 'ONLINE' : 'OFFLINE',
      statusCode: response.status,
      responseTimeMs: elapsed,
      errorMessage: isOnline ? '' : `HTTP ${response.status} ${response.statusText}`,
      checkedAt,
      isDemo: false,
    };
  } catch (err) {
    const elapsed = Math.max(1, Math.round(performance.now() - start));
    return {
      url: rawUrl,
      status: 'OFFLINE',
      statusCode: 0,
      responseTimeMs: elapsed,
      errorMessage: err instanceof Error ? err.message : 'Network request failed',
      checkedAt,
      isDemo: false,
    };
  }
}

// Background scheduler state for registered websites
interface ScheduledTarget {
  websiteId: string;
  name: string;
  url: string;
  intervalMinutes: number;
  lastRunMs: number;
}

const scheduledTargets = new Map<string, ScheduledTarget>();
const scheduledResultsBuffer: Array<MonitorCheckOutput & { websiteId: string; websiteName: string }> = [];

setInterval(async () => {
  const now = Date.now();
  for (const target of scheduledTargets.values()) {
    const intervalMs = Math.max(1, target.intervalMinutes) * 60 * 1000;
    if (now - target.lastRunMs >= intervalMs) {
      target.lastRunMs = now;
      const result = await performLiveUrlCheck(target.url);
      scheduledResultsBuffer.push({
        ...result,
        websiteId: target.websiteId,
        websiteName: target.name,
      });
      if (scheduledResultsBuffer.length > 200) {
        scheduledResultsBuffer.shift();
      }
    }
  }
}, 30000);

// Safe file upload setup
const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'application/pdf': '.pdf',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIME_EXT[file.mimetype] || '.bin';
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_EXT[file.mimetype]) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file type. Allowed: JPEG, PNG, WEBP, GIF, PDF'));
    }
  },
});

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please wait a moment.' },
  });

  app.use('/api', apiLimiter);

  // Serve uploaded files safely
  app.use('/uploads', express.static(UPLOADS_DIR, { dotfiles: 'deny', index: false }));

  // Health route
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  // Live website check endpoint
  const monitorCheckSchema = z.object({
    url: z.string().min(4).max(500),
  });

  app.post('/api/monitor/check', requireAdminAuth, async (req: AuthenticatedRequest, res: Response) => {
    const parsed = monitorCheckSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Valid URL is required' });
    }
    const result = await performLiveUrlCheck(parsed.data.url.trim());
    return res.json(result);
  });

  // Sync monitoring targets for the background scheduler
  const targetsSchema = z.object({
    targets: z.array(
      z.object({
        websiteId: z.string().min(1).max(128),
        name: z.string().min(1).max(120),
        url: z.string().min(4).max(500),
        intervalMinutes: z.number().min(1).max(1440),
      })
    ).max(50),
  });

  app.post('/api/monitor/targets', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    const parsed = targetsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid targets payload' });
    }
    const activeIds = new Set<string>();
    for (const item of parsed.data.targets) {
      activeIds.add(item.websiteId);
      const existing = scheduledTargets.get(item.websiteId);
      scheduledTargets.set(item.websiteId, {
        ...item,
        lastRunMs: existing ? existing.lastRunMs : Date.now(),
      });
    }
    for (const key of scheduledTargets.keys()) {
      if (!activeIds.has(key)) {
        scheduledTargets.delete(key);
      }
    }
    return res.json({ scheduledCount: scheduledTargets.size });
  });

  // Drain pending background scheduler results so client syncs them to Firestore
  app.get('/api/monitor/scheduler-results', requireAdminAuth, (_req: AuthenticatedRequest, res: Response) => {
    const results = scheduledResultsBuffer.splice(0, scheduledResultsBuffer.length);
    return res.json({ results, activeTargets: scheduledTargets.size });
  });

  // Safe file upload endpoint (thumbnails, screenshots, avatars, logos, CV PDFs)
  app.post('/api/upload', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        return res.status(400).json({ error: err.message || 'Upload failed' });
      }
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }
      const resolvedPath = path.resolve(UPLOADS_DIR, req.file.filename);
      if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
        return res.status(400).json({ error: 'Invalid file destination' });
      }
      return res.json({
        url: `/uploads/${req.file.filename}`,
        filename: req.file.filename,
        mimetype: req.file.mimetype,
        size: req.file.size,
      });
    });
  });

  // Vite dev middleware or production static build
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MY DIGITAL HUB server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
