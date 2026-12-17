import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import compression from 'compression';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import cron from 'node-cron';
import {
  canonicalRedirectMiddleware,
  handleRobotsTxt,
  handleSitemapXml,
  injectSeoIntoHtml,
  resolveSeoRoute,
} from './seo.js';
import { resolveChileLocation } from '../shared/chileLocations.js';
import {
  db,
  ROOT_DIR,
  hasAnyOwnerAdmin,
  isEnvAdminConfigured,
  mapAdminRow,
  mapAdminStoryRow,
  mapKycRow,
  mapListingRow,
  mapMotelRow,
  mapReplyRow,
  mapReportRow,
  mapReviewRow,
  mapSecurityLogRow,
  mapStoryRow,
  mapTopicRow,
  mapUserPublic,
  parseJsonSafe,
  runExpirationSweep,
  syncEnvOwnerAdmin,
  writeSecurityLogEntry,
} from './db.js';
import {
  calculateAgeFromBirthDate,
  clampString,
  detectDoxxingContent,
  detectImageMagicMime,
  detectVideoMagicMime,
  formatChileDateTime,
  formatChileanRut,
  generateSafeId,
  isAdultBirthDate,
  isSafeOutboundWebhookUrl,
  sanitizeFileName,
  sanitizeId,
  validateChileanRut,
} from './chileValidation.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const UPLOADS_ROOT = path.join(ROOT_DIR, 'uploads');
const PUBLIC_UPLOADS_DIR = path.join(UPLOADS_ROOT, 'public');
const PUBLIC_LISTINGS_DIR = path.join(PUBLIC_UPLOADS_DIR, 'listings');
const PUBLIC_MOTELS_DIR = path.join(PUBLIC_UPLOADS_DIR, 'motels');
const PUBLIC_SITE_MEDIA_DIR = path.join(PUBLIC_UPLOADS_DIR, 'site-media');
const PRIVATE_KYC_DIR = path.join(UPLOADS_ROOT, 'private', 'kyc');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

fs.mkdirSync(PUBLIC_LISTINGS_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_MOTELS_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_SITE_MEDIA_DIR, { recursive: true });
fs.mkdirSync(PRIVATE_KYC_DIR, { recursive: true });

const ALLOWED_SITE_MEDIA_SLOTS = new Set([
  'slide_1_vip',
  'slide_2_motels',
  'slide_3_masajes',
  'slide_4_video',
  'story_founders',
  'story_chiloe_vip',
  'story_motels',
  'story_elite',
  'story_masajes',
  'story_video',
]);

// Keep JWT signing key exclusively in process.env with a cryptographically strong ephemeral fallback
const JWT_SECRET =
  process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16
    ? process.env.JWT_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const TERMS_VERSION = '2026-11-v3.1-selfhosted';

function signSessionToken(userRow) {
  return jwt.sign({ uid: userRow.uid, email: userRow.email }, JWT_SECRET, { expiresIn: '7d' });
}

function getAuthenticatedUserFromReq(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (!payload || typeof payload !== 'object' || typeof payload.uid !== 'string') return null;
    const row = db.prepare('SELECT * FROM users WHERE uid = ?').get(payload.uid);
    if (!row) return null;
    return mapUserPublic(row);
  } catch {
    return null;
  }
}

function requireAuth(req, res, next) {
  const user = getAuthenticatedUserFromReq(req);
  if (!user) {
    res.status(401).json({ error: 'Sesión no válida o expirada. Inicia sesión nuevamente.' });
    return;
  }
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  const user = getAuthenticatedUserFromReq(req);
  if (!user) {
    res.status(401).json({ error: 'Debes iniciar sesión para acceder a la consola.' });
    return;
  }
  if (!user.isAdmin) {
    res.status(403).json({ error: 'Acceso denegado: se requieren privilegios administrativos.' });
    return;
  }
  req.user = user;
  next();
}

function requireOwner(req, res, next) {
  const user = getAuthenticatedUserFromReq(req);
  if (!user) {
    res.status(401).json({ error: 'Debes iniciar sesión.' });
    return;
  }
  if (!user.isOwner) {
    res.status(403).json({ error: 'Solo el administrador propietario puede ejecutar esta acción.' });
    return;
  }
  req.user = user;
  next();
}

function safeResolveWithin(baseDir, ...segments) {
  const baseResolved = path.resolve(baseDir);
  const target = path.resolve(baseResolved, ...segments);
  if (!target.startsWith(baseResolved + path.sep)) {
    return null;
  }
  return target;
}

function removeFolderConfined(baseDir, folderName) {
  const safeId = sanitizeId(folderName);
  if (!safeId) return;
  const target = safeResolveWithin(baseDir, safeId);
  if (!target) return;
  try {
    fs.rmSync(target, { recursive: true, force: true });
  } catch {
    // Ignore missing folders
  }
}

function sortListingsForDisplay(items) {
  const now = Date.now();
  return [...items].sort((a, b) => {
    const aAvail = (a.availableTodayUntil || 0) > now ? 1 : 0;
    const bAvail = (b.availableTodayUntil || 0) > now ? 1 : 0;
    if (Boolean(b.isVIP) !== Boolean(a.isVIP)) return b.isVIP ? 1 : -1;
    if (bAvail !== aAvail) return bAvail - aAvail;
    const bumpDiff = (b.bumpedAt || 0) - (a.bumpedAt || 0);
    if (bumpDiff !== 0) return bumpDiff;
    return (b.publishedAt || '').localeCompare(a.publishedAt || '');
  });
}

async function dispatchUrgentReportWebhook(report) {
  const urgentReasons = new Set(['menor_de_edad', 'suplantacion', 'doxxing']);
  if (!urgentReasons.has(String(report.reason))) return;
  const webhookUrl = process.env.ALERT_WEBHOOK_URL?.trim();
  if (!webhookUrl || !isSafeOutboundWebhookUrl(webhookUrl)) return;

  const payload = {
    text: `[URGENTE RelaxChiloé] Motivo: ${report.reason} | Objetivo: ${report.listingName} (${report.targetType}) | ID: ${report.listingId} | Detalle: ${String(report.details || '').slice(0, 300)}`,
  };
  try {
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    // Non-blocking alert dispatch
  }
}

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (['image/webp', 'image/jpeg', 'image/png'].includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Formato de imagen no permitido. Solo WebP, JPEG o PNG (máx. 5 MB).'));
    }
  },
});

const videoUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (['video/mp4', 'video/webm'].includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Formato de video no permitido. Solo MP4 o WebM (máx. 10 MB).'));
    }
  },
});

const adminHeroVideoUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (['video/mp4', 'video/webm'].includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Formato de video no permitido. Solo MP4 o WebM (máx. 12 MB).'));
    }
  },
});

let cronStarted = false;
export function startCronJobs() {
  if (cronStarted) return;
  cronStarted = true;
  // Sync env owner admin if configured & run initial expiration sweep on boot
  syncEnvOwnerAdmin();
  runExpirationSweep();

  // Hourly cron in America/Santiago timezone
  cron.schedule(
    '0 * * * *',
    () => {
      try {
        const res = runExpirationSweep();
        if (res.expiredCount > 0 || res.clearedAvailabilityCount > 0) {
          writeSecurityLogEntry(
            'system-cron',
            'cron@relaxchiloe.local',
            'Barrido Automático de Expiraciones',
            'info',
            `Expirados: ${res.expiredCount} anuncios · Disponibilidad 6h limpiada: ${res.clearedAvailabilityCount}.`
          );
        }
      } catch (err) {
        console.error('Cron sweep error:', err);
      }
    },
    { timezone: 'America/Santiago' }
  );
}

function createRateLimiter({ windowMs, max, message }) {
  const buckets = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const entry = buckets.get(ip);
    if (!entry || now > entry.resetAt) {
      buckets.set(ip, { count: 1, resetAt: now + windowMs });
      if (buckets.size > 5000) {
        for (const [k, v] of buckets.entries()) {
          if (now > v.resetAt) buckets.delete(k);
        }
      }
      next();
      return;
    }
    entry.count += 1;
    if (entry.count > max) {
      res.status(429).json({ error: message });
      return;
    }
    next();
  };
}

export function createApp({ serveProductionStatic = process.env.NODE_ENV === 'production' } = {}) {
  syncEnvOwnerAdmin();

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(compression());
  app.use(canonicalRedirectMiddleware);
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (
      req.path === '/api' ||
      req.path.startsWith('/api/') ||
      req.path === '/admin' ||
      req.path.startsWith('/admin/') ||
      req.path === '/admin-portal' ||
      req.path.startsWith('/admin-portal/')
    ) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
    next();
  });
  app.use(express.json({ limit: '2mb' }));

  // Dynamic SEO endpoints (always live from SQLite, never stale static files)
  app.get('/robots.txt', handleRobotsTxt);
  app.get('/sitemap.xml', handleSitemapXml);

  const loginLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: 'Demasiados intentos de inicio de sesión. Espera 15 minutos e intenta nuevamente.',
  });
  const registerLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 8,
    message: 'Demasiados registros desde esta conexión. Intenta nuevamente más tarde.',
  });
  const reportLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 15,
    message: 'Has enviado demasiados reportes recientes. Espera unos minutos.',
  });

  // Public images ONLY (never expose /uploads/private)
  app.use(
    '/uploads/public',
    express.static(PUBLIC_UPLOADS_DIR, {
      dotfiles: 'deny',
      index: false,
      maxAge: '7d',
    })
  );

  // ===========================================================================
  // HEALTH & AUTH ROUTES
  // ===========================================================================
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, backend: 'express-sqlite' });
  });

  app.get('/api/auth/admin-bootstrap-status', (_req, res) => {
    const envConfigured = isEnvAdminConfigured();
    const needsBootstrap = !envConfigured && !hasAnyOwnerAdmin();
    res.json({ needsBootstrap, envConfigured });
  });

  app.post('/api/auth/admin-bootstrap', loginLimiter, (req, res) => {
    if (isEnvAdminConfigured() || hasAnyOwnerAdmin()) {
      res.status(409).json({
        error: 'El administrador principal ya fue configurado. Inicia sesión normalmente.',
      });
      return;
    }

    const email = clampString(req.body?.email, 254).toLowerCase();
    const password = String(req.body?.password || '');
    const displayName = clampString(req.body?.displayName || 'Administrador RelaxChiloé', 80);

    if (!email.includes('@') || email.length < 5) {
      res.status(400).json({ error: 'Ingresa un correo electrónico válido.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'La contraseña de administrador debe tener al menos 8 caracteres.' });
      return;
    }

    const now = Date.now();
    const hash = bcrypt.hashSync(password, 10);

    const tx = db.transaction(() => {
      if (hasAnyOwnerAdmin()) return null;
      const existing = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
      let uid;
      if (existing) {
        uid = existing.uid;
        db.prepare(
          'UPDATE users SET passwordHash = ?, displayName = ?, role = ?, isOwner = 1, updatedAt = ? WHERE uid = ?'
        ).run(hash, displayName, 'admin', now, uid);
      } else {
        uid = generateSafeId('owner');
        db.prepare(
          `INSERT INTO users (uid, email, passwordHash, displayName, role, isOwner, favoritesJson, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, 'admin', 1, '[]', ?, ?)`
        ).run(uid, email, hash, displayName, now, now);
      }
      db.prepare(
        'INSERT OR REPLACE INTO admins (uid, email, grantedBy, createdAt) VALUES (?, ?, ?, ?)'
      ).run(uid, email, 'bootstrap', now);
      writeSecurityLogEntry(
        uid,
        email,
        'Configuración Inicial de Administrador',
        'success',
        `Cuenta propietaria inicializada para ${email}.`
      );
      return db.prepare('SELECT * FROM users WHERE uid = ?').get(uid);
    });

    const ownerRow = tx();
    if (!ownerRow) {
      res.status(409).json({ error: 'El administrador principal ya fue reclamado.' });
      return;
    }

    const token = signSessionToken(ownerRow);
    res.status(201).json({ token, user: mapUserPublic(ownerRow) });
  });

  app.post('/api/auth/register', registerLimiter, (req, res) => {
    const email = clampString(req.body?.email, 254).toLowerCase();
    const password = String(req.body?.password || '');
    const displayName = clampString(req.body?.displayName || email.split('@')[0] || 'Usuario', 80);

    if (!email.includes('@') || email.length < 5) {
      res.status(400).json({ error: 'Ingresa un correo electrónico válido.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres.' });
      return;
    }
    if (displayName.length < 2) {
      res.status(400).json({ error: 'Ingresa un apodo o alias de al menos 2 caracteres.' });
      return;
    }

    const existing = db.prepare('SELECT uid FROM users WHERE email = ?').get(email);
    if (existing) {
      res.status(409).json({ error: 'Este correo ya tiene una cuenta registrada. Inicia sesión.' });
      return;
    }

    const uid = generateSafeId('usr');
    const now = Date.now();
    const hash = bcrypt.hashSync(password, 10);

    db.prepare(
      `INSERT INTO users (uid, email, passwordHash, displayName, role, isOwner, favoritesJson, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, 'user', 0, '[]', ?, ?)`
    ).run(uid, email, hash, displayName, now, now);

    const userRow = db.prepare('SELECT * FROM users WHERE uid = ?').get(uid);
    const token = signSessionToken(userRow);
    res.status(201).json({ token, user: mapUserPublic(userRow) });
  });

  app.post('/api/auth/login', loginLimiter, (req, res) => {
    const email = clampString(req.body?.email, 254).toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      res.status(400).json({ error: 'Ingresa tu correo y contraseña.' });
      return;
    }

    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!row || !bcrypt.compareSync(password, row.passwordHash)) {
      res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
      return;
    }

    const token = signSessionToken(row);
    res.json({ token, user: mapUserPublic(row) });
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    res.json({ user: req.user });
  });

  app.put('/api/auth/favorites', requireAuth, (req, res) => {
    const incoming = Array.isArray(req.body?.favorites) ? req.body.favorites : [];
    const safeFavs = incoming
      .map((id) => sanitizeId(String(id)))
      .filter(Boolean)
      .slice(0, 50);
    db.prepare('UPDATE users SET favoritesJson = ?, updatedAt = ? WHERE uid = ?').run(
      JSON.stringify(safeFavs),
      Date.now(),
      req.user.uid
    );
    res.json({ favorites: safeFavs });
  });

  // ===========================================================================
  // LOCAL SECURE UPLOADS (PUBLIC LISTINGS/MOTELS & PRIVATE KYC)
  // ===========================================================================
  app.post('/api/uploads/public', requireAuth, (req, res) => {
    uploadMiddleware.single('file')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Error al subir la imagen.' });
        return;
      }
      if (!req.file || !req.file.buffer) {
        res.status(400).json({ error: 'No se recibió ningún archivo de imagen.' });
        return;
      }

      const detected = detectImageMagicMime(req.file.buffer);
      if (!detected) {
        res.status(400).json({ error: 'El archivo no corresponde a una imagen WebP, JPEG o PNG válida.' });
        return;
      }

      const rawScope = req.body?.scope;
      const scope =
        rawScope === 'motel'
          ? 'motel'
          : rawScope === 'site_media'
          ? 'site_media'
          : 'listing';
      if ((scope === 'motel' || scope === 'site_media') && !req.user.isAdmin) {
        res.status(403).json({ error: 'Solo administración puede subir este tipo de fotografía.' });
        return;
      }

      if (scope === 'site_media') {
        const fileName = sanitizeFileName(
          `${req.body?.kind ? sanitizeId(req.body.kind) : 'media'}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.${detected.ext}`
        );
        const finalPath = safeResolveWithin(PUBLIC_SITE_MEDIA_DIR, fileName);
        if (!finalPath) {
          res.status(400).json({ error: 'Nombre de archivo inválido.' });
          return;
        }
        fs.writeFileSync(finalPath, req.file.buffer);
        res.status(201).json({
          url: `/uploads/public/site-media/${fileName}`,
          fileName,
          targetId: 'site_media',
        });
        return;
      }

      const targetId = sanitizeId(req.body?.targetId || generateSafeId(scope === 'motel' ? 'motel' : 'ad'));
      if (!targetId) {
        res.status(400).json({ error: 'Identificador de destino inválido.' });
        return;
      }

      if (scope === 'listing') {
        const existingListing = db.prepare('SELECT ownerId FROM listings WHERE id = ?').get(targetId);
        if (existingListing && existingListing.ownerId !== req.user.uid && !req.user.isAdmin) {
          res.status(403).json({ error: 'No tienes permisos para subir fotos en este anuncio.' });
          return;
        }
      }

      const baseDir = scope === 'motel' ? PUBLIC_MOTELS_DIR : PUBLIC_LISTINGS_DIR;
      const folderPath = safeResolveWithin(baseDir, targetId);
      if (!folderPath) {
        res.status(400).json({ error: 'Ruta de destino inválida.' });
        return;
      }

      fs.mkdirSync(folderPath, { recursive: true });
      const fileName = sanitizeFileName(
        `${req.body?.kind ? sanitizeId(req.body.kind) : 'img'}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.${detected.ext}`
      );
      const finalPath = safeResolveWithin(folderPath, fileName);
      if (!finalPath) {
        res.status(400).json({ error: 'Nombre de archivo inválido.' });
        return;
      }

      fs.writeFileSync(finalPath, req.file.buffer);
      const urlPath =
        scope === 'motel'
          ? `/uploads/public/motels/${targetId}/${fileName}`
          : `/uploads/public/listings/${targetId}/${fileName}`;

      res.status(201).json({ url: urlPath, fileName, targetId });
    });
  });

  app.post('/api/uploads/video', requireAuth, (req, res) => {
    videoUploadMiddleware.single('file')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Error al subir el video corto.' });
        return;
      }
      if (!req.file || !req.file.buffer) {
        res.status(400).json({ error: 'No se recibió ningún archivo de video.' });
        return;
      }

      const detected = detectVideoMagicMime(req.file.buffer);
      if (!detected) {
        res.status(400).json({
          error: 'El archivo no corresponde a un video MP4 o WebM válido (máx. 10 MB).',
        });
        return;
      }

      if (req.body?.scope === 'site_media') {
        if (!req.user.isAdmin) {
          res.status(403).json({ error: 'Solo administración puede subir videos de portada/stories.' });
          return;
        }
        const fileName = sanitizeFileName(
          `storyvid_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.${detected.ext}`
        );
        const finalPath = safeResolveWithin(PUBLIC_SITE_MEDIA_DIR, fileName);
        if (!finalPath) {
          res.status(400).json({ error: 'Nombre de archivo inválido.' });
          return;
        }
        fs.writeFileSync(finalPath, req.file.buffer);
        res.status(201).json({
          url: `/uploads/public/site-media/${fileName}`,
          storagePath: `public/site-media/${fileName}`,
          fileName,
          targetId: 'site_media',
        });
        return;
      }

      const targetId = sanitizeId(req.body?.targetId || generateSafeId('ad'));
      if (!targetId) {
        res.status(400).json({ error: 'Identificador de anuncio inválido.' });
        return;
      }

      const existingListing = db.prepare('SELECT ownerId FROM listings WHERE id = ?').get(targetId);
      if (existingListing && existingListing.ownerId !== req.user.uid && !req.user.isAdmin) {
        res.status(403).json({ error: 'No tienes permisos para subir video en este anuncio.' });
        return;
      }

      const folderPath = safeResolveWithin(PUBLIC_LISTINGS_DIR, targetId);
      if (!folderPath) {
        res.status(400).json({ error: 'Ruta de destino inválida.' });
        return;
      }

      fs.mkdirSync(folderPath, { recursive: true });
      const fileName = sanitizeFileName(
        `clip_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.${detected.ext}`
      );
      const finalPath = safeResolveWithin(folderPath, fileName);
      if (!finalPath) {
        res.status(400).json({ error: 'Nombre de archivo inválido.' });
        return;
      }

      fs.writeFileSync(finalPath, req.file.buffer);
      const urlPath = `/uploads/public/listings/${targetId}/${fileName}`;
      const storagePath = `public/listings/${targetId}/${fileName}`;

      res.status(201).json({ url: urlPath, storagePath, fileName, targetId });
    });
  });

  // ===========================================================================
  // SITE MEDIA HERO / BANNER / STORY VIDEO SLOTS (PUBLIC READ + ADMIN WRITE)
  // ===========================================================================
  app.get('/api/site-media', (_req, res) => {
    const rows = db
      .prepare('SELECT slotKey, videoUrl, imageUrl, title, subtitle, linkUrl, updatedAt FROM site_media_slots')
      .all();
    const slots = {};
    for (const row of rows) {
      if (!ALLOWED_SITE_MEDIA_SLOTS.has(row.slotKey)) continue;
      const validVideo =
        typeof row.videoUrl === 'string' && row.videoUrl.startsWith('/uploads/public/site-media/')
          ? row.videoUrl
          : '';
      const validImage =
        typeof row.imageUrl === 'string' && row.imageUrl.startsWith('/uploads/public/')
          ? row.imageUrl
          : undefined;
      if (validVideo || validImage || row.title) {
        slots[row.slotKey] = {
          videoUrl: validVideo,
          imageUrl: validImage,
          title: row.title || undefined,
          subtitle: row.subtitle || undefined,
          linkUrl: row.linkUrl || undefined,
          updatedAt: row.updatedAt,
        };
      }
    }
    const directStories = db
      .prepare('SELECT * FROM admin_stories ORDER BY createdAt DESC LIMIT 20')
      .all()
      .map(mapAdminStoryRow);
    res.json({ slots, directStories });
  });

  app.post('/api/admin/site-media/:slotKey', requireAdmin, (req, res) => {
    const slotKey = sanitizeId(req.params.slotKey);
    if (!ALLOWED_SITE_MEDIA_SLOTS.has(slotKey)) {
      res.status(400).json({ error: 'Espacio de video de portada inválido.' });
      return;
    }

    adminHeroVideoUploadMiddleware.single('file')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Error al subir el video de portada.' });
        return;
      }
      if (!req.file || !req.file.buffer) {
        res.status(400).json({ error: 'No se recibió ningún archivo de video.' });
        return;
      }

      const detected = detectVideoMagicMime(req.file.buffer);
      if (!detected) {
        res.status(400).json({
          error: 'El archivo no es un video MP4 o WebM válido (máx. 12 MB).',
        });
        return;
      }

      const existing = db
        .prepare('SELECT storagePath FROM site_media_slots WHERE slotKey = ?')
        .get(slotKey);

      const fileName = sanitizeFileName(
        `${slotKey}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.${detected.ext}`
      );
      const finalPath = safeResolveWithin(PUBLIC_SITE_MEDIA_DIR, fileName);
      if (!finalPath) {
        res.status(400).json({ error: 'Ruta de destino inválida.' });
        return;
      }

      fs.writeFileSync(finalPath, req.file.buffer);

      // Clean up previous file for this slot if present
      if (existing?.storagePath) {
        const prevName = path.basename(existing.storagePath);
        const prevPath = safeResolveWithin(PUBLIC_SITE_MEDIA_DIR, prevName);
        if (prevPath && prevPath !== finalPath) {
          try {
            fs.rmSync(prevPath, { force: true });
          } catch {
            // Ignore missing file
          }
        }
      }

      const urlPath = `/uploads/public/site-media/${fileName}`;
      const storagePath = `public/site-media/${fileName}`;
      const now = Date.now();

      db.prepare(
        `INSERT INTO site_media_slots (slotKey, videoUrl, storagePath, updatedBy, updatedAt)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(slotKey) DO UPDATE SET
           videoUrl = excluded.videoUrl,
           storagePath = excluded.storagePath,
           updatedBy = excluded.updatedBy,
           updatedAt = excluded.updatedAt`
      ).run(slotKey, urlPath, storagePath, req.user.email, now);

      writeSecurityLogEntry(
        req.user.uid,
        req.user.email,
        'Video de Portada Actualizado',
        'success',
        `Se cargó video MP4/WebM en espacio "${slotKey}" (${fileName}).`
      );

      res.status(201).json({ slotKey, videoUrl: urlPath, updatedAt: now });
    });
  });

  app.delete('/api/admin/site-media/:slotKey', requireAdmin, (req, res) => {
    const slotKey = sanitizeId(req.params.slotKey);
    if (!ALLOWED_SITE_MEDIA_SLOTS.has(slotKey)) {
      res.status(400).json({ error: 'Espacio de video inválido.' });
      return;
    }

    const existing = db
      .prepare('SELECT storagePath FROM site_media_slots WHERE slotKey = ?')
      .get(slotKey);

    if (existing?.storagePath) {
      const prevName = path.basename(existing.storagePath);
      const prevPath = safeResolveWithin(PUBLIC_SITE_MEDIA_DIR, prevName);
      if (prevPath) {
        try {
          fs.rmSync(prevPath, { force: true });
        } catch {
          // Ignore missing file
        }
      }
    }

    db.prepare('DELETE FROM site_media_slots WHERE slotKey = ?').run(slotKey);

    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      'Video de Portada Restaurado',
      'info',
      `Se quitó el video del espacio "${slotKey}" (restaurado a fotografía editorial).`
    );

    res.json({ ok: true });
  });

  app.post('/api/uploads/kyc', requireAuth, (req, res) => {
    uploadMiddleware.single('file')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Error al subir documento E-KYC.' });
        return;
      }
      if (!req.file || !req.file.buffer) {
        res.status(400).json({ error: 'No se recibió ningún documento.' });
        return;
      }

      const detected = detectImageMagicMime(req.file.buffer);
      if (!detected) {
        res.status(400).json({ error: 'El documento debe ser una imagen válida (WebP, JPEG o PNG).' });
        return;
      }

      const listingId = sanitizeId(req.body?.listingId || '');
      if (!listingId) {
        res.status(400).json({ error: 'Identificador de anuncio requerido para subir KYC.' });
        return;
      }

      const existingListing = db.prepare('SELECT ownerId FROM listings WHERE id = ?').get(listingId);
      if (existingListing && existingListing.ownerId !== req.user.uid && !req.user.isAdmin) {
        res.status(403).json({ error: 'No tienes permisos para subir documentos en este expediente.' });
        return;
      }

      const folderPath = safeResolveWithin(PRIVATE_KYC_DIR, listingId);
      if (!folderPath) {
        res.status(400).json({ error: 'Ruta KYC inválida.' });
        return;
      }

      fs.mkdirSync(folderPath, { recursive: true });
      const docKind = sanitizeId(req.body?.kind || 'kyc_doc') || 'kyc_doc';
      const fileName = sanitizeFileName(
        `${docKind}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.${detected.ext}`
      );
      const finalPath = safeResolveWithin(folderPath, fileName);
      if (!finalPath) {
        res.status(400).json({ error: 'Nombre de archivo KYC inválido.' });
        return;
      }

      fs.writeFileSync(finalPath, req.file.buffer);
      res.status(201).json({
        url: `/api/admin/kyc-file/${listingId}/${fileName}`,
        fileName,
        listingId,
      });
    });
  });

  // Protected private KYC file streaming endpoint (requireAdmin + automatic security_logs audit)
  app.get('/api/admin/kyc-file/:listingId/:filename', requireAdmin, (req, res) => {
    const listingId = sanitizeId(req.params.listingId);
    const filename = sanitizeFileName(req.params.filename);

    if (!listingId || !filename || filename.includes('..') || filename.includes('/')) {
      res.status(400).json({ error: 'Parámetros de archivo inválidos.' });
      return;
    }

    const filePath = safeResolveWithin(PRIVATE_KYC_DIR, listingId, filename);
    if (!filePath || !fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Documento no disponible o ya eliminado tras verificación.' });
      return;
    }

    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      'Lectura de Archivo Privado E-KYC',
      'info',
      `Acceso autenticado a /private/kyc/${listingId}/${filename}`
    );

    const ext = path.extname(filename).toLowerCase();
    const contentType =
      ext === '.webp' ? 'image/webp' : ext === '.png' ? 'image/png' : 'image/jpeg';

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'private, no-store, max-age=0');
    res.sendFile(filePath);
  });

  // ===========================================================================
  // PUBLIC & ADVERTISER LISTINGS
  // ===========================================================================
  app.get('/api/listings', (_req, res) => {
    const now = Date.now();
    const rows = db
      .prepare(
        `SELECT * FROM listings
         WHERE status = 'active' AND (expiresAt IS NULL OR expiresAt = 0 OR expiresAt > ?)`
      )
      .all(now);
    res.json({ listings: sortListingsForDisplay(rows.map(mapListingRow)) });
  });

  app.get('/api/listings/mine', requireAuth, (req, res) => {
    const rows = db.prepare('SELECT * FROM listings WHERE ownerId = ?').all(req.user.uid);
    res.json({ listings: sortListingsForDisplay(rows.map(mapListingRow)) });
  });

  app.post('/api/listings', requireAuth, (req, res) => {
    const input = req.body || {};
    const name = clampString(input.name, 80);
    const legalFullName = clampString(input.legalFullName, 120);
    const birthDate = clampString(input.birthDate, 12);
    const title = clampString(input.title, 160);
    const description = clampString(input.description, 2000);
    const photos = Array.isArray(input.photos) ? input.photos.slice(0, 8).map((p) => String(p)) : [];
    const thumbPhotos = Array.isArray(input.thumbPhotos)
      ? input.thumbPhotos.slice(0, 8).map((p) => String(p))
      : null;

    if (name.length < 2) {
      res.status(400).json({ error: 'Ingresa tu nombre artístico (mínimo 2 caracteres).' });
      return;
    }
    if (!isAdultBirthDate(birthDate)) {
      res.status(400).json({ error: 'Debes acreditar mayoría de edad (+18 años) con una fecha de nacimiento válida.' });
      return;
    }
    if (legalFullName.length < 4) {
      res.status(400).json({ error: 'Ingresa tu nombre legal completo tal como figura en tu cédula.' });
      return;
    }
    if (!validateChileanRut(input.advertiserRUT)) {
      res.status(400).json({ error: 'El RUT chileno ingresado no es válido (verificación Módulo 11).' });
      return;
    }
    if (title.length < 5 || description.length < 10) {
      res.status(400).json({ error: 'Título (mín. 5) y descripción (mín. 10) son obligatorios.' });
      return;
    }
    if (photos.length === 0) {
      res.status(400).json({ error: 'Debes subir al menos 1 foto para publicar tu anuncio.' });
      return;
    }
    if (!input.idDocumentData || !input.idDocumentBackData || !input.selfieLivenessData) {
      res.status(400).json({ error: 'Debes adjuntar cédula (anverso y reverso) y selfie de prueba de vida.' });
      return;
    }

    const computedAge = calculateAgeFromBirthDate(birthDate) || 18;
    const listingId = input.listingId ? sanitizeId(input.listingId) : generateSafeId('ad');
    const existing = db.prepare('SELECT id FROM listings WHERE id = ?').get(listingId);
    if (existing) {
      res.status(409).json({ error: 'Ya existe un anuncio con este identificador.' });
      return;
    }

    const planId = ['basic', 'destacado', 'vip_top'].includes(input.planId) ? input.planId : 'basic';
    const cleanWhatsapp = clampString(String(input.whatsapp || '').replace(/\D/g, '') || '56900000000', 30);
    const services = Array.isArray(input.services)
      ? input.services.slice(0, 20).map((s) => clampString(s, 60))
      : [];
    const tags = Array.isArray(input.tags)
      ? input.tags.slice(0, 10).map((t) => clampString(t, 40))
      : [];
    const now = Date.now();
    const todayIso = new Date(now).toISOString().split('T')[0];

    const rawVideoUrl = typeof input.videoUrl === 'string' ? clampString(input.videoUrl, 300) : '';
    const safeVideoUrl = rawVideoUrl.startsWith('/uploads/public/listings/') ? rawVideoUrl : null;
    const rawVideoStoragePath =
      typeof input.videoStoragePath === 'string' ? clampString(input.videoStoragePath, 300) : '';
    const safeVideoStoragePath =
      safeVideoUrl && rawVideoStoragePath.startsWith('public/listings/')
        ? rawVideoStoragePath
        : null;

    const resolvedGeo = resolveChileLocation(input.region || 'los-lagos', input.comuna || 'Castro (Chiloé)');
    const isTouring = input.isTouring ? 1 : 0;
    const touringUntil =
      isTouring && input.touringUntil ? clampString(input.touringUntil, 40) : null;

    const tx = db.transaction(() => {
      db.prepare(
        `INSERT INTO listings (
          id, ownerId, name, age, birthDate, category, tier, tagsJson, providerType, region, region_slug, comuna, city_slug, is_touring, touring_until,
          title, description, photosJson, thumbPhotosJson, videoUrl, videoStoragePath, phone, whatsapp, hourlyRateCLP, halfHourRateCLP,
          servicesJson, nationality, includesPlace, doesHomeDelivery, isVerified, isVIP, isTop, isElite,
          planId, viewsCount, whatsappClicks, rating, reviewsCount, schedule, publishedAt, status, createdAt, updatedAt
        ) VALUES (
          ?, ?, ?, ?, ?, ?, 'standard', ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, 0, 0, 0, 0,
          ?, 0, 0, 5.0, 0, ?, ?, 'pending', ?, ?
        )`
      ).run(
        listingId,
        req.user.uid,
        name,
        Math.min(99, Math.max(18, computedAge)),
        birthDate,
        clampString(input.category || 'elite', 40),
        tags.length > 0 ? JSON.stringify(tags) : null,
        input.providerType === 'agencia' ? 'agencia' : 'independiente',
        clampString(resolvedGeo.regionName, 80),
        clampString(resolvedGeo.regionSlug, 60),
        clampString(resolvedGeo.cityName, 80),
        clampString(resolvedGeo.citySlug, 80),
        isTouring,
        touringUntil,
        title,
        description,
        JSON.stringify(photos),
        thumbPhotos ? JSON.stringify(thumbPhotos) : null,
        safeVideoUrl,
        safeVideoStoragePath,
        clampString(input.phone || '+56 9 0000 0000', 30),
        cleanWhatsapp.length >= 6 ? cleanWhatsapp : '56900000000',
        Math.min(5000000, Math.max(0, Math.round(Number(input.hourlyRateCLP) || 0))),
        Math.min(5000000, Math.max(0, Math.round(Number(input.halfHourRateCLP) || 0))),
        JSON.stringify(services),
        clampString(input.nationality || 'Chilena', 50),
        input.includesPlace ? 1 : 0,
        input.doesHomeDelivery ? 1 : 0,
        planId,
        clampString(input.schedule || 'Lunes a Sábado 10:00 a 22:00 hrs', 120),
        todayIso,
        now,
        now
      );

      db.prepare(
        `INSERT INTO kyc_verifications (
          listingId, ownerId, ownerEmail, advertiserName, legalFullName, birthDate, advertiserRUT,
          idDocumentData, idDocumentBackData, selfieLivenessData, paymentProofData, paymentRefNumber,
          paymentAmountCLP, planId, acceptedLegalAdult, acceptedConsentContent, acceptedNeutralPlatform,
          termsVersion, kycStatus, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 1, ?, 'pending', ?, ?)`
      ).run(
        listingId,
        req.user.uid,
        req.user.email,
        name,
        legalFullName,
        birthDate,
        formatChileanRut(input.advertiserRUT),
        clampString(input.idDocumentData, 350000),
        clampString(input.idDocumentBackData, 350000),
        clampString(input.selfieLivenessData, 350000),
        input.paymentProofData ? clampString(input.paymentProofData, 350000) : null,
        input.paymentRefNumber ? clampString(input.paymentRefNumber, 60) : null,
        input.paymentAmountCLP ? Math.min(5000000, Math.round(Number(input.paymentAmountCLP))) : null,
        planId,
        TERMS_VERSION,
        now,
        now
      );
    });

    tx();
    res.status(201).json({ listingId });
  });

  app.patch('/api/listings/:id/owner', requireAuth, (req, res) => {
    const id = sanitizeId(req.params.id);
    const existingRow = db.prepare('SELECT * FROM listings WHERE id = ?').get(id);
    if (!existingRow) {
      res.status(404).json({ error: 'Anuncio no encontrado.' });
      return;
    }
    if (existingRow.ownerId !== req.user.uid && !req.user.isAdmin) {
      res.status(403).json({ error: 'No puedes editar anuncios de otro usuario.' });
      return;
    }

    const listing = mapListingRow(existingRow);
    const body = req.body || {};
    const cleanTitle = clampString(body.title ?? listing.title, 160);
    const cleanDesc = clampString(body.description ?? listing.description, 2000);
    const incomingPhotos = Array.isArray(body.photos) ? body.photos.slice(0, 8) : undefined;
    const photosChanged =
      Boolean(incomingPhotos) && JSON.stringify(incomingPhotos) !== JSON.stringify(listing.photos);
    const textChanged = cleanTitle !== listing.title || cleanDesc !== listing.description;

    let pendingChangesJson = existingRow.pendingChangesJson;
    let queuedForModeration = false;

    if (textChanged || photosChanged) {
      const pending = { submittedAt: Date.now() };
      if (cleanTitle !== listing.title) pending.title = cleanTitle;
      if (cleanDesc !== listing.description) pending.description = cleanDesc;
      if (photosChanged && incomingPhotos && incomingPhotos.length > 0) {
        pending.photos = incomingPhotos;
      }
      pendingChangesJson = JSON.stringify(pending);
      queuedForModeration = true;
    }

    const resolvedOwnerGeo = resolveChileLocation(
      body.region ?? listing.region,
      body.comuna ?? listing.comuna
    );
    const nextIsTouring =
      body.isTouring !== undefined ? (body.isTouring ? 1 : 0) : existingRow.is_touring ? 1 : 0;
    const nextTouringUntil = nextIsTouring
      ? body.touringUntil !== undefined
        ? body.touringUntil
          ? clampString(body.touringUntil, 40)
          : null
        : existingRow.touring_until || null
      : null;

    db.prepare(
      `UPDATE listings
       SET region = ?, region_slug = ?, comuna = ?, city_slug = ?, is_touring = ?, touring_until = ?,
           hourlyRateCLP = ?, halfHourRateCLP = ?, schedule = ?, phone = ?, whatsapp = ?,
           includesPlace = ?, doesHomeDelivery = ?, pendingChangesJson = ?, updatedAt = ?
       WHERE id = ?`
    ).run(
      clampString(resolvedOwnerGeo.regionName, 80),
      clampString(resolvedOwnerGeo.regionSlug, 60),
      clampString(resolvedOwnerGeo.cityName, 80),
      clampString(resolvedOwnerGeo.citySlug, 80),
      nextIsTouring,
      nextTouringUntil,
      Math.min(5000000, Math.max(0, Math.round(Number(body.hourlyRateCLP ?? listing.hourlyRateCLP)))),
      Math.min(5000000, Math.max(0, Math.round(Number(body.halfHourRateCLP ?? listing.halfHourRateCLP ?? 0)))),
      clampString(body.schedule ?? listing.schedule, 120),
      clampString(body.phone ?? listing.phone, 30),
      clampString(String(body.whatsapp ?? listing.whatsapp).replace(/\D/g, ''), 30),
      body.includesPlace ? 1 : 0,
      body.doesHomeDelivery ? 1 : 0,
      pendingChangesJson,
      Date.now(),
      id
    );

    res.json({ ok: true, queuedForModeration });
  });

  // Update or remove optional short presentation video on an advertiser's own listing
  app.patch('/api/listings/:id/video', requireAuth, (req, res) => {
    const id = sanitizeId(req.params.id);
    const existingRow = db
      .prepare('SELECT ownerId, videoUrl, videoStoragePath FROM listings WHERE id = ?')
      .get(id);
    if (!existingRow) {
      res.status(404).json({ error: 'Anuncio no encontrado.' });
      return;
    }
    if (existingRow.ownerId !== req.user.uid && !req.user.isAdmin) {
      res.status(403).json({ error: 'No tienes permisos para modificar el video de este anuncio.' });
      return;
    }

    const incomingUrl = typeof req.body?.videoUrl === 'string' ? req.body.videoUrl.trim() : null;
    const incomingPath =
      typeof req.body?.videoStoragePath === 'string' ? req.body.videoStoragePath.trim() : null;

    let nextVideoUrl = null;
    let nextStoragePath = null;

    if (incomingUrl) {
      const expectedPrefix = `/uploads/public/listings/${id}/`;
      if (!incomingUrl.startsWith(expectedPrefix) || incomingUrl.includes('..')) {
        res.status(400).json({
          error: 'Solo se permiten videos subidos directamente a RelaxChiloé (no enlaces externos).',
        });
        return;
      }
      nextVideoUrl = clampString(incomingUrl, 300);
      nextStoragePath =
        incomingPath && incomingPath.startsWith(`public/listings/${id}/`) && !incomingPath.includes('..')
          ? clampString(incomingPath, 300)
          : `public/listings/${id}/${path.basename(nextVideoUrl)}`;
    }

    // Delete previous video file if replaced or removed
    if (existingRow.videoUrl && existingRow.videoUrl !== nextVideoUrl) {
      const oldFileName = path.basename(existingRow.videoUrl);
      const oldFullPath = safeResolveWithin(PUBLIC_LISTINGS_DIR, id, oldFileName);
      if (oldFullPath) {
        try {
          fs.rmSync(oldFullPath, { force: true });
        } catch {
          // Ignore missing file
        }
      }
    }

    db.prepare(
      'UPDATE listings SET videoUrl = ?, videoStoragePath = ?, updatedAt = ? WHERE id = ?'
    ).run(nextVideoUrl, nextStoragePath, Date.now(), id);

    res.json({ ok: true, videoUrl: nextVideoUrl, videoStoragePath: nextStoragePath });
  });

  app.patch('/api/listings/:id/available-today', requireAuth, (req, res) => {
    const id = sanitizeId(req.params.id);
    const existingRow = db.prepare('SELECT ownerId, status FROM listings WHERE id = ?').get(id);
    if (!existingRow) {
      res.status(404).json({ error: 'Anuncio no encontrado.' });
      return;
    }
    if (existingRow.ownerId !== req.user.uid && !req.user.isAdmin) {
      res.status(403).json({ error: 'No autorizado.' });
      return;
    }
    const enable = Boolean(req.body?.enable);
    const durationHours = Math.min(12, Math.max(1, Number(req.body?.durationHours) || 6));
    const untilMs = enable ? Date.now() + durationHours * 60 * 60 * 1000 : 0;

    db.prepare('UPDATE listings SET availableTodayUntil = ?, updatedAt = ? WHERE id = ?').run(
      untilMs,
      Date.now(),
      id
    );
    res.json({ availableTodayUntil: untilMs });
  });

  app.patch('/api/listings/:id/pause', requireAuth, (req, res) => {
    const id = sanitizeId(req.params.id);
    const existingRow = db.prepare('SELECT ownerId, status FROM listings WHERE id = ?').get(id);
    if (!existingRow) {
      res.status(404).json({ error: 'Anuncio no encontrado.' });
      return;
    }
    if (existingRow.ownerId !== req.user.uid && !req.user.isAdmin) {
      res.status(403).json({ error: 'No autorizado.' });
      return;
    }
    if (existingRow.status !== 'active' && existingRow.status !== 'paused') {
      res.status(400).json({ error: 'Solo se pueden pausar o reanudar anuncios aprobados.' });
      return;
    }
    const nextStatus = existingRow.status === 'active' ? 'paused' : 'active';
    db.prepare('UPDATE listings SET status = ?, updatedAt = ? WHERE id = ?').run(
      nextStatus,
      Date.now(),
      id
    );
    res.json({ status: nextStatus });
  });

  app.post('/api/listings/:id/resubmit-kyc', requireAuth, (req, res) => {
    const id = sanitizeId(req.params.id);
    const existingRow = db.prepare('SELECT ownerId, status FROM listings WHERE id = ?').get(id);
    if (!existingRow) {
      res.status(404).json({ error: 'Anuncio no encontrado.' });
      return;
    }
    if (existingRow.ownerId !== req.user.uid) {
      res.status(403).json({ error: 'Solo la dueña del anuncio puede reenviar su E-KYC.' });
      return;
    }
    if (existingRow.status !== 'rejected') {
      res.status(400).json({ error: 'Solo se puede reenviar E-KYC en anuncios rechazados.' });
      return;
    }

    const now = Date.now();
    const { idDocumentData, idDocumentBackData, selfieLivenessData } = req.body || {};

    const tx = db.transaction(() => {
      db.prepare(
        `UPDATE listings SET status = 'pending', rejectionReason = NULL, updatedAt = ? WHERE id = ?`
      ).run(now, id);

      const kyc = db.prepare('SELECT * FROM kyc_verifications WHERE listingId = ?').get(id);
      if (kyc) {
        db.prepare(
          `UPDATE kyc_verifications
           SET kycStatus = 'pending',
               reviewNotes = NULL,
               idDocumentData = COALESCE(?, idDocumentData),
               idDocumentBackData = COALESCE(?, idDocumentBackData),
               selfieLivenessData = COALESCE(?, selfieLivenessData),
               updatedAt = ?
           WHERE listingId = ?`
        ).run(
          idDocumentData ? clampString(idDocumentData, 350000) : null,
          idDocumentBackData ? clampString(idDocumentBackData, 350000) : null,
          selfieLivenessData ? clampString(selfieLivenessData, 350000) : null,
          now,
          id
        );
      }
    });

    tx();
    res.json({ ok: true });
  });

  app.post('/api/listings/:id/renewal', requireAuth, (req, res) => {
    const id = sanitizeId(req.params.id);
    const existingRow = db.prepare('SELECT ownerId, isVerified FROM listings WHERE id = ?').get(id);
    if (!existingRow) {
      res.status(404).json({ error: 'Anuncio no encontrado.' });
      return;
    }
    if (existingRow.ownerId !== req.user.uid) {
      res.status(403).json({ error: 'No autorizado.' });
      return;
    }
    if (!existingRow.isVerified) {
      res.status(400).json({ error: 'Solo los anuncios ya verificados con E-KYC pueden renovar en 1 clic.' });
      return;
    }

    const planId = req.body?.planId === 'vip_top' ? 'vip_top' : 'destacado';
    const paymentRefNumber = clampString(req.body?.paymentRefNumber, 60);
    if (paymentRefNumber.length < 3) {
      res.status(400).json({ error: 'Ingresa un número de operación o folio válido.' });
      return;
    }

    const renewal = {
      planId,
      paymentRefNumber,
      submittedAt: Date.now(),
    };
    if (req.body?.paymentProofData) {
      renewal.paymentProofData = clampString(req.body.paymentProofData, 350000);
    }

    db.prepare('UPDATE listings SET renewalRequestJson = ?, updatedAt = ? WHERE id = ?').run(
      JSON.stringify(renewal),
      Date.now(),
      id
    );
    res.json({ ok: true });
  });

  // ARCOP Full Erasure: deletes listing + KYC + reviews + disk folders
  app.delete('/api/listings/:id', requireAuth, (req, res) => {
    const id = sanitizeId(req.params.id);
    const existingRow = db.prepare('SELECT id, ownerId, name FROM listings WHERE id = ?').get(id);
    if (!existingRow) {
      res.status(404).json({ error: 'Anuncio no encontrado.' });
      return;
    }
    if (existingRow.ownerId !== req.user.uid && !req.user.isAdmin) {
      res.status(403).json({ error: 'No tienes permisos para eliminar este anuncio.' });
      return;
    }

    const tx = db.transaction(() => {
      db.prepare('DELETE FROM reviews WHERE listingId = ?').run(id);
      db.prepare('DELETE FROM kyc_verifications WHERE listingId = ?').run(id);
      db.prepare('DELETE FROM listings WHERE id = ?').run(id);
    });
    tx();

    // Physically purge both public listing photos & private KYC folder
    removeFolderConfined(PUBLIC_LISTINGS_DIR, id);
    removeFolderConfined(PRIVATE_KYC_DIR, id);

    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      'Eliminación Total ARCOP',
      'warning',
      `Anuncio "${existingRow.name}" (${id}), expediente E-KYC, reseñas y archivos físicos purgados.`
    );

    res.json({ ok: true });
  });

  app.post('/api/listings/:id/view', (req, res) => {
    const id = sanitizeId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }
    db.prepare('UPDATE listings SET viewsCount = viewsCount + 1 WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  app.post('/api/listings/:id/whatsapp', (req, res) => {
    const id = sanitizeId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }
    db.prepare('UPDATE listings SET whatsappClicks = whatsappClicks + 1 WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  // ===========================================================================
  // REVIEWS (1 REVIEW PER AUTH USER PER LISTING)
  // ===========================================================================
  app.get('/api/listings/:id/reviews', (req, res) => {
    const id = sanitizeId(req.params.id);
    const rows = db
      .prepare(
        `SELECT * FROM reviews WHERE listingId = ? AND status = 'visible' ORDER BY createdAt DESC`
      )
      .all(id);
    res.json({ reviews: rows.map(mapReviewRow) });
  });

  app.post('/api/listings/:id/reviews', requireAuth, (req, res) => {
    const listingId = sanitizeId(req.params.id);
    const comment = clampString(req.body?.comment, 800);
    const author = clampString(req.body?.author || req.user.displayName || 'Cliente Verificado', 60);
    const rating = Math.min(5, Math.max(1, Math.round(Number(req.body?.rating) || 5)));

    if (comment.length < 5) {
      res.status(400).json({ error: 'Escribe al menos 5 caracteres para publicar tu opinión.' });
      return;
    }
    const doxErr = detectDoxxingContent(comment);
    if (doxErr) {
      res.status(400).json({ error: doxErr });
      return;
    }

    const already = db
      .prepare('SELECT id FROM reviews WHERE listingId = ? AND authorId = ?')
      .get(listingId, req.user.uid);
    if (already) {
      res.status(409).json({
        error: 'Ya publicaste una reseña para este perfil (máximo 1 reseña por usuario).',
      });
      return;
    }

    const reviewId = sanitizeId(req.user.uid);
    const now = Date.now();
    const dateStr = new Date(now).toLocaleDateString('es-CL');

    const tx = db.transaction(() => {
      db.prepare(
        `INSERT INTO reviews (id, listingId, authorId, author, rating, date, comment, verifiedEncounter, status, createdAt, updatedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, 'visible', ?, ?)`
      ).run(`${listingId}_${reviewId}`, listingId, req.user.uid, author, rating, dateStr, comment, now, now);

      const stats = db
        .prepare(
          `SELECT COUNT(*) AS cnt, AVG(rating) AS avgRating FROM reviews WHERE listingId = ? AND status = 'visible'`
        )
        .get(listingId);

      db.prepare('UPDATE listings SET reviewsCount = ?, rating = ?, updatedAt = ? WHERE id = ?').run(
        stats?.cnt || 1,
        Number((stats?.avgRating || rating).toFixed(1)),
        now,
        listingId
      );
    });
    tx();

    res.status(201).json({ ok: true });
  });

  app.patch('/api/listings/:id/reviews/:reviewId/reply', requireAuth, (req, res) => {
    const listingId = sanitizeId(req.params.id);
    const reviewId = sanitizeId(req.params.reviewId);
    const listing = db.prepare('SELECT ownerId FROM listings WHERE id = ?').get(listingId);
    if (!listing) {
      res.status(404).json({ error: 'Anuncio no encontrado.' });
      return;
    }
    if (listing.ownerId !== req.user.uid && !req.user.isAdmin) {
      res.status(403).json({ error: 'Solo la dueña del anuncio puede responder reseñas.' });
      return;
    }

    const replyText = clampString(req.body?.replyText, 600);
    if (replyText.length < 2) {
      res.status(400).json({ error: 'Escribe una respuesta válida.' });
      return;
    }
    const doxErr = detectDoxxingContent(replyText);
    if (doxErr) {
      res.status(400).json({ error: doxErr });
      return;
    }

    db.prepare(
      'UPDATE reviews SET replyFromAdvertiser = ?, updatedAt = ? WHERE id = ? AND listingId = ?'
    ).run(replyText, Date.now(), reviewId, listingId);
    res.json({ ok: true });
  });

  // ===========================================================================
  // REPORTS (ALLOWS ANONYMOUS URGENT SUBMISSIONS)
  // ===========================================================================
  app.post('/api/reports', reportLimiter, (req, res) => {
    const user = getAuthenticatedUserFromReq(req);
    const reporterId = user ? user.uid : 'anonymous';
    const listingId = sanitizeId(req.body?.listingId || 'general') || 'general';
    const listingName = clampString(req.body?.listingName || 'Portal RelaxChiloé', 120);
    const targetType = ['listing', 'review', 'forum_topic', 'general'].includes(req.body?.targetType)
      ? req.body.targetType
      : 'listing';
    const reason = [
      'fotos_falsas',
      'suplantacion',
      'menor_de_edad',
      'estafa',
      'doxxing',
      'otro',
    ].includes(req.body?.reason)
      ? req.body.reason
      : 'otro';
    const details = clampString(req.body?.details, 1000);

    if (details.length < 5) {
      res.status(400).json({ error: 'Describe el motivo de tu denuncia (mínimo 5 caracteres).' });
      return;
    }

    const id = generateSafeId('rep');
    const now = Date.now();
    db.prepare(
      `INSERT INTO reports (id, listingId, listingName, reporterId, targetType, reason, details, status, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?, ?)`
    ).run(id, listingId, listingName, reporterId, targetType, reason, details, now, now);

    // Fire-and-forget webhook alert if urgent reason
    dispatchUrgentReportWebhook({ id, listingId, listingName, targetType, reason, details });

    res.status(201).json({ id, ok: true });
  });

  // ===========================================================================
  // PUBLIC MOTELS, FORUM & STORIES
  // ===========================================================================
  app.get('/api/motels', (_req, res) => {
    const rows = db
      .prepare('SELECT * FROM motels WHERE active = 1 AND authorizationConfirmed = 1 ORDER BY createdAt DESC')
      .all();
    res.json({ motels: rows.map(mapMotelRow) });
  });

  app.get('/api/forum/topics', (_req, res) => {
    const rows = db
      .prepare(`SELECT * FROM forum_topics WHERE status = 'visible' ORDER BY isPinned DESC, createdAt DESC`)
      .all();
    res.json({ topics: rows.map(mapTopicRow) });
  });

  app.post('/api/forum/topics', requireAuth, (req, res) => {
    const title = clampString(req.body?.title, 160);
    const content = clampString(req.body?.content, 3000);
    const comuna = clampString(req.body?.comuna || 'Castro (Centro)', 80);
    const author = clampString(req.body?.author || req.user.displayName || 'Vecino Chiloé', 60);
    const category = ['experiencias', 'seguridad', 'preguntas', 'lista_negra'].includes(
      req.body?.category
    )
      ? req.body.category
      : 'experiencias';

    if (title.length < 4 || content.length < 10) {
      res.status(400).json({ error: 'Completa el título (mín. 4) y mensaje (mín. 10 caracteres).' });
      return;
    }
    const doxErr = detectDoxxingContent(`${title} ${content}`);
    if (doxErr) {
      res.status(400).json({ error: doxErr });
      return;
    }

    const id = generateSafeId('topic');
    const now = Date.now();
    db.prepare(
      `INSERT INTO forum_topics (id, authorId, author, title, category, comuna, content, repliesCount, viewsCount, lastActivity, isPinned, status, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, 1, ?, 0, 'visible', ?, ?)`
    ).run(id, req.user.uid, author, title, category, comuna, content, formatChileDateTime(new Date(now)), now, now);

    res.status(201).json({ id });
  });

  app.get('/api/forum/topics/:id/replies', (req, res) => {
    const topicId = sanitizeId(req.params.id);
    const rows = db
      .prepare(`SELECT * FROM forum_replies WHERE topicId = ? AND status = 'visible' ORDER BY createdAt ASC`)
      .all(topicId);
    res.json({ replies: rows.map(mapReplyRow) });
  });

  app.post('/api/forum/topics/:id/replies', requireAuth, (req, res) => {
    const topicId = sanitizeId(req.params.id);
    const content = clampString(req.body?.content, 1500);
    const author = clampString(req.body?.author || req.user.displayName || 'Usuario Chiloé', 60);

    if (content.length < 2) {
      res.status(400).json({ error: 'Escribe una respuesta válida.' });
      return;
    }
    const doxErr = detectDoxxingContent(content);
    if (doxErr) {
      res.status(400).json({ error: doxErr });
      return;
    }

    const replyId = generateSafeId('rep');
    const now = Date.now();
    const dateLabel = formatChileDateTime(new Date(now));
    const isMod = req.user.isAdmin ? 1 : 0;

    const tx = db.transaction(() => {
      db.prepare(
        `INSERT INTO forum_replies (id, topicId, authorId, author, content, date, isModerator, status, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'visible', ?)`
      ).run(replyId, topicId, req.user.uid, author, content, dateLabel, isMod, now);

      db.prepare(
        `UPDATE forum_topics SET repliesCount = repliesCount + 1, lastActivity = ?, updatedAt = ? WHERE id = ?`
      ).run(dateLabel, now, topicId);
    });
    tx();

    res.status(201).json({ id: replyId });
  });

  app.get('/api/stories', (_req, res) => {
    const rows = db
      .prepare(`SELECT * FROM stories WHERE status = 'published' ORDER BY createdAt DESC`)
      .all();
    res.json({ stories: rows.map(mapStoryRow) });
  });

  app.post('/api/stories', requireAuth, (req, res) => {
    const title = clampString(req.body?.title, 160);
    const content = clampString(req.body?.content, 6000);
    const comuna = clampString(req.body?.comuna || 'Castro', 80);
    const author = clampString(req.body?.author || req.user.displayName || 'Escritor Isleño', 60);
    const tags = Array.isArray(req.body?.tags)
      ? req.body.tags.map((t) => clampString(t, 30)).filter(Boolean).slice(0, 8)
      : [];

    if (title.length < 4 || content.length < 20) {
      res.status(400).json({ error: 'El relato debe tener título (mín. 4) y contenido (mín. 20 caracteres).' });
      return;
    }
    const doxErr = detectDoxxingContent(`${title} ${content}`);
    if (doxErr) {
      res.status(400).json({ error: doxErr });
      return;
    }

    const id = generateSafeId('story');
    const now = Date.now();
    const excerpt = clampString(content.length > 160 ? `${content.slice(0, 157)}...` : content, 260);
    db.prepare(
      `INSERT INTO stories (id, authorId, author, title, comuna, date, readsCount, likesCount, excerpt, content, tagsJson, status, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, 1, 0, ?, ?, ?, 'published', ?, ?)`
    ).run(
      id,
      req.user.uid,
      author,
      title,
      comuna,
      new Date(now).toISOString().split('T')[0],
      excerpt,
      content,
      JSON.stringify(tags),
      now,
      now
    );

    res.status(201).json({ id });
  });

  app.post('/api/stories/:id/like', requireAuth, (req, res) => {
    const id = sanitizeId(req.params.id);
    db.prepare('UPDATE stories SET likesCount = likesCount + 1, updatedAt = ? WHERE id = ?').run(
      Date.now(),
      id
    );
    res.json({ ok: true });
  });

  // ===========================================================================
  // ADMIN CONSOLE ROUTES (/api/admin/* — STRICT requireAdmin)
  // ===========================================================================
  app.get('/api/admin/listings', requireAdmin, (_req, res) => {
    const rows = db.prepare('SELECT * FROM listings').all();
    res.json({ listings: sortListingsForDisplay(rows.map(mapListingRow)) });
  });

  app.get('/api/admin/kyc', requireAdmin, (_req, res) => {
    const rows = db.prepare('SELECT * FROM kyc_verifications ORDER BY createdAt DESC').all();
    res.json({ records: rows.map(mapKycRow) });
  });

  app.get('/api/admin/reports', requireAdmin, (_req, res) => {
    const rows = db.prepare('SELECT * FROM reports ORDER BY createdAt DESC').all();
    const mapped = rows.map(mapReportRow).sort((a, b) => {
      if (a.status === 'open' && a.reason === 'menor_de_edad' && b.reason !== 'menor_de_edad') return -1;
      if (b.status === 'open' && b.reason === 'menor_de_edad' && a.reason !== 'menor_de_edad') return 1;
      return 0;
    });
    res.json({ reports: mapped });
  });

  app.get('/api/admin/logs', requireAdmin, (_req, res) => {
    const rows = db
      .prepare('SELECT * FROM security_logs ORDER BY createdAt DESC LIMIT 80')
      .all();
    res.json({ logs: rows.map(mapSecurityLogRow) });
  });

  app.post('/api/admin/logs', requireAdmin, (req, res) => {
    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      req.body?.event || 'Evento Administrativo',
      req.body?.status || 'info',
      req.body?.details || ''
    );
    res.status(201).json({ ok: true });
  });

  app.get('/api/admin/motels', requireAdmin, (_req, res) => {
    const rows = db.prepare('SELECT * FROM motels ORDER BY createdAt DESC').all();
    res.json({ motels: rows.map(mapMotelRow) });
  });

  app.get('/api/admin/forum/topics', requireAdmin, (_req, res) => {
    const rows = db.prepare('SELECT * FROM forum_topics ORDER BY createdAt DESC').all();
    res.json({ topics: rows.map(mapTopicRow) });
  });

  app.get('/api/admin/stories', requireAdmin, (_req, res) => {
    const rows = db.prepare('SELECT * FROM stories ORDER BY createdAt DESC').all();
    res.json({ stories: rows.map(mapStoryRow) });
  });

  app.get('/api/admin/moderators', requireAdmin, (_req, res) => {
    const rows = db.prepare('SELECT * FROM admins ORDER BY createdAt DESC').all();
    res.json({ admins: rows.map(mapAdminRow) });
  });

  // Approve E-KYC + AUTO-PURGE physical ID/selfie files from disk for maximum privacy!
  app.post('/api/admin/kyc/:listingId/approve', requireAdmin, (req, res) => {
    const listingId = sanitizeId(req.params.listingId);
    const listingRow = db.prepare('SELECT * FROM listings WHERE id = ?').get(listingId);
    if (!listingRow) {
      res.status(404).json({ error: 'Anuncio no encontrado.' });
      return;
    }

    const grantVIP = Boolean(req.body?.grantVIP);
    const grantTop = Boolean(req.body?.grantTop);
    const days = Number(req.body?.durationDays) || (listingRow.planId === 'vip_top' ? 30 : 15);
    const now = Date.now();
    const expiresAt = now + days * 24 * 60 * 60 * 1000;
    const tier = grantVIP
      ? 'vip'
      : grantTop
      ? 'top'
      : listingRow.planId === 'destacado'
      ? 'featured'
      : 'standard';
    const notes = clampString(
      req.body?.notes || 'E-KYC verificado y aprobado. Cédula y selfie auto-eliminados del servidor.',
      400
    );

    const tx = db.transaction(() => {
      db.prepare(
        `UPDATE listings
         SET status = 'active', isVerified = 1, verifiedAt = COALESCE(verifiedAt, ?),
             isVIP = ?, isTop = ?, tier = ?, expiresAt = ?, bumpedAt = ?, rejectionReason = NULL, updatedAt = ?
         WHERE id = ?`
      ).run(now, grantVIP ? 1 : 0, grantTop ? 1 : 0, tier, expiresAt, now, now, listingId);

      // Clear physical ID/selfie paths from DB after approval (zero residual biometric/ID retention)
      db.prepare(
        `UPDATE kyc_verifications
         SET kycStatus = 'approved',
             reviewNotes = ?,
             idDocumentData = NULL,
             idDocumentBackData = NULL,
             selfieLivenessData = NULL,
             updatedAt = ?
         WHERE listingId = ?`
      ).run(notes, now, listingId);
    });
    tx();

    // Physically delete ID & selfie files from /uploads/private/kyc/{listingId}
    removeFolderConfined(PRIVATE_KYC_DIR, listingId);

    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      'E-KYC Aprobado y Documentos Auto-Eliminados',
      'success',
      `Se aprobó "${listingRow.name}" (${listingRow.comuna}) · Plan ${days} días · VIP: ${grantVIP ? 'Sí' : 'No'}. Archivos físicos de cédula/selfie eliminados del disco.`
    );

    res.json({ ok: true });
  });

  app.post('/api/admin/listings/:id/reject', requireAdmin, (req, res) => {
    const id = sanitizeId(req.params.id);
    const listingRow = db.prepare('SELECT name FROM listings WHERE id = ?').get(id);
    if (!listingRow) {
      res.status(404).json({ error: 'Anuncio no encontrado.' });
      return;
    }
    const reason = clampString(
      req.body?.reason || 'Documentación o fotos no cumplen las políticas +18.',
      300
    );
    const now = Date.now();

    const tx = db.transaction(() => {
      db.prepare(
        `UPDATE listings SET status = 'rejected', isVerified = 0, isVIP = 0, isTop = 0, rejectionReason = ?, updatedAt = ? WHERE id = ?`
      ).run(reason, now, id);
      db.prepare(
        `UPDATE kyc_verifications SET kycStatus = 'rejected', reviewNotes = ?, updatedAt = ? WHERE listingId = ?`
      ).run(reason, now, id);
    });
    tx();

    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      'Anuncio Rechazado en Moderación',
      'warning',
      `Se rechazó "${listingRow.name}": ${reason}`
    );
    res.json({ ok: true });
  });

  app.post('/api/admin/listings/:id/renewal/approve', requireAdmin, (req, res) => {
    const id = sanitizeId(req.params.id);
    const row = db.prepare('SELECT * FROM listings WHERE id = ?').get(id);
    if (!row || !row.renewalRequestJson) {
      res.status(404).json({ error: 'Solicitud de renovación no encontrada.' });
      return;
    }
    const reqObj = parseJsonSafe(row.renewalRequestJson, null);
    if (!reqObj) {
      res.status(400).json({ error: 'Datos de renovación inválidos.' });
      return;
    }
    const days = reqObj.planId === 'vip_top' ? 30 : 15;
    const now = Date.now();
    const baseExpiry = row.expiresAt && row.expiresAt > now ? Number(row.expiresAt) : now;
    const nextExpiry = baseExpiry + days * 24 * 60 * 60 * 1000;
    const isVip = reqObj.planId === 'vip_top';

    db.prepare(
      `UPDATE listings
       SET status = 'active', planId = ?, isVIP = ?, isTop = 1, tier = ?, expiresAt = ?, bumpedAt = ?, renewalRequestJson = NULL, updatedAt = ?
       WHERE id = ?`
    ).run(reqObj.planId, isVip ? 1 : 0, isVip ? 'vip' : 'featured', nextExpiry, now, now, id);

    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      'Renovación de Plan Aprobada',
      'success',
      `Renovación de "${row.name}" (${reqObj.planId}, +${days} días, folio ${reqObj.paymentRefNumber}).`
    );
    res.json({ ok: true });
  });

  app.post('/api/admin/listings/:id/renewal/reject', requireAdmin, (req, res) => {
    const id = sanitizeId(req.params.id);
    const row = db.prepare('SELECT name, renewalRequestJson FROM listings WHERE id = ?').get(id);
    if (!row) {
      res.status(404).json({ error: 'Anuncio no encontrado.' });
      return;
    }
    const reqObj = parseJsonSafe(row.renewalRequestJson, null);
    db.prepare('UPDATE listings SET renewalRequestJson = NULL, updatedAt = ? WHERE id = ?').run(
      Date.now(),
      id
    );
    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      'Renovación de Plan Rechazada',
      'warning',
      `Se rechazó renovación de "${row.name}" (folio ${reqObj?.paymentRefNumber || 'sin folio'}).`
    );
    res.json({ ok: true });
  });

  app.post('/api/admin/listings/:id/pending-changes/approve', requireAdmin, (req, res) => {
    const id = sanitizeId(req.params.id);
    const row = db.prepare('SELECT * FROM listings WHERE id = ?').get(id);
    if (!row || !row.pendingChangesJson) {
      res.status(404).json({ error: 'Sin cambios pendientes.' });
      return;
    }
    const pending = parseJsonSafe(row.pendingChangesJson, {});
    const nextTitle = pending.title ? clampString(pending.title, 160) : row.title;
    const nextDesc = pending.description ? clampString(pending.description, 2000) : row.description;
    const nextPhotosJson =
      Array.isArray(pending.photos) && pending.photos.length > 0
        ? JSON.stringify(pending.photos.slice(0, 8))
        : row.photosJson;

    db.prepare(
      `UPDATE listings SET title = ?, description = ?, photosJson = ?, pendingChangesJson = NULL, updatedAt = ? WHERE id = ?`
    ).run(nextTitle, nextDesc, nextPhotosJson, Date.now(), id);

    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      'Edición Re-Moderada Aprobada',
      'success',
      `Se aprobaron cambios de texto/fotos de "${row.name}".`
    );
    res.json({ ok: true });
  });

  app.post('/api/admin/listings/:id/pending-changes/reject', requireAdmin, (req, res) => {
    const id = sanitizeId(req.params.id);
    const row = db.prepare('SELECT name FROM listings WHERE id = ?').get(id);
    if (!row) {
      res.status(404).json({ error: 'Anuncio no encontrado.' });
      return;
    }
    db.prepare('UPDATE listings SET pendingChangesJson = NULL, updatedAt = ? WHERE id = ?').run(
      Date.now(),
      id
    );
    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      'Edición Re-Moderada Rechazada',
      'warning',
      `Se descartaron los cambios propuestos para "${row.name}".`
    );
    res.json({ ok: true });
  });

  app.post('/api/admin/listings/:id/toggle-vip', requireAdmin, (req, res) => {
    const id = sanitizeId(req.params.id);
    const row = db.prepare('SELECT name, isVIP FROM listings WHERE id = ?').get(id);
    if (!row) {
      res.status(404).json({ error: 'Anuncio no encontrado.' });
      return;
    }
    const nextVip = row.isVIP ? 0 : 1;
    const now = Date.now();
    db.prepare(
      'UPDATE listings SET isVIP = ?, tier = ?, bumpedAt = ?, updatedAt = ? WHERE id = ?'
    ).run(nextVip, nextVip ? 'vip' : 'standard', now, now, id);
    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      'Cambio de Estado VIP',
      'info',
      `${row.name}: VIP ${nextVip ? 'activado' : 'desactivado'}`
    );
    res.json({ ok: true });
  });

  app.post('/api/admin/listings/:id/toggle-verified', requireAdmin, (req, res) => {
    const id = sanitizeId(req.params.id);
    const row = db.prepare('SELECT name, isVerified FROM listings WHERE id = ?').get(id);
    if (!row) {
      res.status(404).json({ error: 'Anuncio no encontrado.' });
      return;
    }
    const nextVer = row.isVerified ? 0 : 1;
    const now = Date.now();
    db.prepare(
      'UPDATE listings SET isVerified = ?, verifiedAt = CASE WHEN ? = 1 THEN COALESCE(verifiedAt, ?) ELSE verifiedAt END, updatedAt = ? WHERE id = ?'
    ).run(nextVer, nextVer, now, now, id);
    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      'Cambio de Insignia 100% Real',
      'info',
      `${row.name}: Verificación ${nextVer ? 'otorgada' : 'retirada'}`
    );
    res.json({ ok: true });
  });

  app.post('/api/admin/listings/autosube-vip', requireAdmin, (req, res) => {
    const vips = db
      .prepare(`SELECT id FROM listings WHERE isVIP = 1 AND status = 'active'`)
      .all();
    const now = Date.now();
    const stmt = db.prepare('UPDATE listings SET bumpedAt = ?, updatedAt = ? WHERE id = ?');
    const tx = db.transaction(() => {
      vips.forEach((v, idx) => stmt.run(now + (vips.length - idx), now, v.id));
    });
    tx();
    if (vips.length > 0) {
      writeSecurityLogEntry(
        req.user.uid,
        req.user.email,
        'Ejecución Autosube VIP',
        'success',
        `Se reposicionaron ${vips.length} anuncios VIP en la portada.`
      );
    }
    res.json({ updatedCount: vips.length });
  });

  app.post('/api/admin/listings/seed-demo', requireAdmin, (req, res) => {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const now = Date.now();
    let inserted = 0;

    const existsStmt = db.prepare('SELECT id FROM listings WHERE id = ?');
    const insertStmt = db.prepare(
      `INSERT INTO listings (
        id, ownerId, name, age, category, tier, providerType, agencyName, region, comuna,
        title, description, photosJson, phone, whatsapp, hourlyRateCLP, halfHourRateCLP, rateUSD,
        servicesJson, whatTheyOfferDetailsJson, nationality, heightCm, hairColor, includesPlace,
        doesHomeDelivery, isVerified, isVIP, isTop, isElite, viewsCount, whatsappClicks, rating,
        reviewsCount, schedule, publishedAt, bumpedAt, status, createdAt, updatedAt
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, 'active', ?, ?
      )`
    );

    const tx = db.transaction(() => {
      for (const item of items) {
        const safeId = sanitizeId(item.id);
        if (!safeId || existsStmt.get(safeId)) continue;
        insertStmt.run(
          safeId,
          req.user.uid,
          clampString(item.name, 80),
          Math.max(18, Number(item.age) || 22),
          clampString(item.category, 40),
          item.isElite ? 'elite' : item.isVIP ? 'vip' : item.isTop ? 'top' : 'standard',
          item.providerType === 'agencia' ? 'agencia' : 'independiente',
          item.agencyName ? clampString(item.agencyName, 80) : null,
          clampString(item.region, 60),
          clampString(item.comuna, 80),
          clampString(item.title, 160),
          clampString(item.description, 2000),
          JSON.stringify(Array.isArray(item.photos) ? item.photos.slice(0, 8) : []),
          clampString(item.phone, 30),
          clampString(item.whatsapp, 30),
          Number(item.hourlyRateCLP) || 50000,
          item.halfHourRateCLP !== undefined ? Number(item.halfHourRateCLP) : null,
          item.rateUSD !== undefined ? Number(item.rateUSD) : null,
          JSON.stringify(Array.isArray(item.services) ? item.services.slice(0, 20) : []),
          Array.isArray(item.whatTheyOfferDetails)
            ? JSON.stringify(item.whatTheyOfferDetails.slice(0, 12))
            : null,
          clampString(item.nationality || 'Chilena', 50),
          item.heightCm !== undefined ? Number(item.heightCm) : null,
          item.hairColor ? clampString(item.hairColor, 40) : null,
          item.includesPlace ? 1 : 0,
          item.doesHomeDelivery ? 1 : 0,
          item.isVerified ? 1 : 0,
          item.isVIP ? 1 : 0,
          item.isTop ? 1 : 0,
          item.isElite ? 1 : 0,
          Number(item.viewsCount) || 0,
          Number(item.whatsappClicks) || 0,
          Number(item.rating) || 5.0,
          Number(item.reviewsCount) || 0,
          clampString(item.schedule || 'Lunes a Domingo', 120),
          clampString(item.publishedAt || '2026-11-24', 40),
          now,
          now,
          now
        );
        inserted += 1;
      }
    });
    tx();

    if (inserted > 0) {
      writeSecurityLogEntry(
        req.user.uid,
        req.user.email,
        'Importación de Catálogo Base',
        'success',
        `Se cargaron ${inserted} perfiles iniciales en SQLite.`
      );
    }
    res.json({ insertedCount: inserted });
  });

  app.post('/api/admin/listings/purge-demo', requireAdmin, (req, res) => {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(sanitizeId).filter(Boolean) : [];
    let removed = 0;
    const delStmt = db.prepare('DELETE FROM listings WHERE id = ?');
    const tx = db.transaction(() => {
      for (const id of ids) {
        const r = delStmt.run(id);
        removed += r.changes || 0;
      }
    });
    tx();

    if (removed > 0) {
      writeSecurityLogEntry(
        req.user.uid,
        req.user.email,
        'Purga de Catálogo Demo',
        'warning',
        `Se eliminaron ${removed} perfiles de demostración inicial para dejar solo anunciantes reales.`
      );
    }
    res.json({ removedCount: removed });
  });

  app.post('/api/admin/cron/expire', requireAdmin, (req, res) => {
    const result = runExpirationSweep();
    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      'Barrido Manual de Expiraciones',
      'info',
      `Expirados: ${result.expiredCount} · Disponibilidad 6h limpiada: ${result.clearedAvailabilityCount}.`
    );
    res.json(result);
  });

  app.post('/api/admin/reports/:id/resolve', requireAdmin, (req, res) => {
    const id = sanitizeId(req.params.id);
    const report = db.prepare('SELECT * FROM reports WHERE id = ?').get(id);
    if (!report) {
      res.status(404).json({ error: 'Denuncia no encontrada.' });
      return;
    }

    const nextStatus = req.body?.nextStatus === 'dismissed' ? 'dismissed' : 'resolved';
    const adminNote = clampString(req.body?.adminNote || 'Revisado por administración', 400);
    const suspendTarget = Boolean(req.body?.suspendTarget);
    const now = Date.now();

    const tx = db.transaction(() => {
      db.prepare('UPDATE reports SET status = ?, adminNote = ?, updatedAt = ? WHERE id = ?').run(
        nextStatus,
        adminNote,
        now,
        id
      );

      if (suspendTarget && report.listingId && report.listingId !== 'general') {
        if (report.targetType === 'forum_topic') {
          db.prepare(`UPDATE forum_topics SET status = 'hidden', updatedAt = ? WHERE id = ?`).run(
            now,
            report.listingId
          );
        } else {
          db.prepare(
            `UPDATE listings SET status = 'rejected', rejectionReason = ?, isVIP = 0, isTop = 0, updatedAt = ? WHERE id = ?`
          ).run(clampString(`Suspendido tras denuncia: ${report.reason}`, 300), now, report.listingId);
        }
      }
    });
    tx();

    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      suspendTarget ? 'Baja Inmediata por Denuncia' : 'Denuncia Gestionada',
      suspendTarget ? 'danger' : 'info',
      `Reporte (${report.reason}) sobre "${report.listingName}" marcado como ${nextStatus}.`
    );
    res.json({ ok: true });
  });

  // Admin Motels
  app.post('/api/admin/motels', requireAdmin, (req, res) => {
    const input = req.body || {};
    if (!input.authorizationConfirmed) {
      res.status(400).json({ error: 'Debes confirmar autorización oficial del establecimiento.' });
      return;
    }
    const id = generateSafeId('motel');
    const now = Date.now();
    const features = Array.isArray(input.features)
      ? input.features.slice(0, 12).map((f) => clampString(f, 60))
      : [];

    db.prepare(
      `INSERT INTO motels (
        id, name, comuna, region, address, price3HoursCLP, priceOvernightCLP, rating,
        phone, whatsapp, website, featuresJson, photo, discretionLevel, active,
        authorizationConfirmed, authorizedBy, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 4.9, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?, ?)`
    ).run(
      id,
      clampString(input.name, 100),
      clampString(input.comuna, 80),
      clampString(input.region || 'chiloe', 60),
      clampString(input.address, 160),
      Math.max(0, Math.round(Number(input.price3HoursCLP) || 0)),
      Math.max(0, Math.round(Number(input.priceOvernightCLP) || 0)),
      clampString(input.phone, 30),
      input.whatsapp ? clampString(input.whatsapp, 30) : null,
      input.website ? clampString(input.website, 200) : null,
      JSON.stringify(features),
      clampString(input.photo, 350000),
      ['Máxima', 'Alta', 'Privada'].includes(input.discretionLevel)
        ? input.discretionLevel
        : 'Máxima',
      clampString(input.authorizedBy, 100),
      now,
      now
    );

    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      'Motel Autorizado Publicado',
      'success',
      `Recinto "${input.name}" (${input.comuna}) publicado con autorización de ${input.authorizedBy}.`
    );
    res.status(201).json({ id });
  });

  app.patch('/api/admin/motels/:id/toggle', requireAdmin, (req, res) => {
    const id = sanitizeId(req.params.id);
    const row = db.prepare('SELECT name, active FROM motels WHERE id = ?').get(id);
    if (!row) {
      res.status(404).json({ error: 'Motel no encontrado.' });
      return;
    }
    const nextActive = row.active ? 0 : 1;
    db.prepare('UPDATE motels SET active = ?, updatedAt = ? WHERE id = ?').run(
      nextActive,
      Date.now(),
      id
    );
    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      'Cambio de Visibilidad de Motel',
      'info',
      `"${row.name}" marcado como ${nextActive ? 'activo' : 'oculto'}.`
    );
    res.json({ ok: true });
  });

  app.delete('/api/admin/motels/:id', requireAdmin, (req, res) => {
    const id = sanitizeId(req.params.id);
    const row = db.prepare('SELECT name FROM motels WHERE id = ?').get(id);
    if (!row) {
      res.status(404).json({ error: 'Motel no encontrado.' });
      return;
    }
    db.prepare('DELETE FROM motels WHERE id = ?').run(id);
    removeFolderConfined(PUBLIC_MOTELS_DIR, id);
    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      'Motel Eliminado',
      'warning',
      `Se eliminó el recinto "${row.name}" de la guía.`
    );
    res.json({ ok: true });
  });

  // Admin Forum & Stories Moderation
  app.patch('/api/admin/forum/topics/:id/toggle', requireAdmin, (req, res) => {
    const id = sanitizeId(req.params.id);
    const row = db.prepare('SELECT title, status FROM forum_topics WHERE id = ?').get(id);
    if (!row) {
      res.status(404).json({ error: 'Tema no encontrado.' });
      return;
    }
    const nextStatus = row.status === 'visible' ? 'hidden' : 'visible';
    db.prepare('UPDATE forum_topics SET status = ?, updatedAt = ? WHERE id = ?').run(
      nextStatus,
      Date.now(),
      id
    );
    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      'Moderación de Foro',
      nextStatus === 'hidden' ? 'warning' : 'info',
      `Tema "${row.title}" marcado como ${nextStatus}.`
    );
    res.json({ ok: true });
  });

  app.delete('/api/admin/forum/topics/:id', requireAdmin, (req, res) => {
    const id = sanitizeId(req.params.id);
    const row = db.prepare('SELECT title FROM forum_topics WHERE id = ?').get(id);
    if (!row) {
      res.status(404).json({ error: 'Tema no encontrado.' });
      return;
    }
    const tx = db.transaction(() => {
      db.prepare('DELETE FROM forum_replies WHERE topicId = ?').run(id);
      db.prepare('DELETE FROM forum_topics WHERE id = ?').run(id);
    });
    tx();
    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      'Tema de Foro Eliminado',
      'danger',
      `Se eliminó el tema "${row.title}" por moderación.`
    );
    res.json({ ok: true });
  });

  app.patch('/api/admin/stories/:id/toggle', requireAdmin, (req, res) => {
    const id = sanitizeId(req.params.id);
    const row = db.prepare('SELECT title, status FROM stories WHERE id = ?').get(id);
    if (!row) {
      res.status(404).json({ error: 'Relato no encontrado.' });
      return;
    }
    const nextStatus = row.status === 'published' ? 'hidden' : 'published';
    db.prepare('UPDATE stories SET status = ?, updatedAt = ? WHERE id = ?').run(
      nextStatus,
      Date.now(),
      id
    );
    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      'Moderación de Relato',
      nextStatus === 'hidden' ? 'warning' : 'info',
      `Relato "${row.title}" marcado como ${nextStatus}.`
    );
    res.json({ ok: true });
  });

  app.delete('/api/admin/stories/:id', requireAdmin, (req, res) => {
    const id = sanitizeId(req.params.id);
    const row = db.prepare('SELECT title FROM stories WHERE id = ?').get(id);
    if (!row) {
      res.status(404).json({ error: 'Relato no encontrado.' });
      return;
    }
    db.prepare('DELETE FROM stories WHERE id = ?').run(id);
    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      'Relato Eliminado',
      'danger',
      `Se eliminó el relato "${row.title}".`
    );
    res.json({ ok: true });
  });

  // Owner-only Secondary Moderators Management
  app.post('/api/admin/moderators', requireOwner, (req, res) => {
    const rawEmail = clampString(req.body?.email, 254).toLowerCase();
    const rawUid = sanitizeId(req.body?.uid || '');

    let targetUser = null;
    if (rawEmail && rawEmail.includes('@')) {
      targetUser = db.prepare('SELECT * FROM users WHERE email = ?').get(rawEmail);
    }
    if (!targetUser && rawUid) {
      targetUser = db.prepare('SELECT * FROM users WHERE uid = ?').get(rawUid);
    }
    if (!targetUser) {
      res.status(404).json({
        error: 'El usuario debe crear una cuenta en RelaxChiloé primero antes de recibir rol de moderador.',
      });
      return;
    }

    const now = Date.now();
    db.prepare(
      'INSERT OR REPLACE INTO admins (uid, email, grantedBy, createdAt) VALUES (?, ?, ?, ?)'
    ).run(targetUser.uid, targetUser.email, req.user.email, now);
    db.prepare('UPDATE users SET role = ?, updatedAt = ? WHERE uid = ?').run(
      'admin',
      now,
      targetUser.uid
    );

    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      'Moderador Secundario Autorizado',
      'success',
      `Se concedió acceso administrativo a ${targetUser.email} (UID: ${targetUser.uid}).`
    );
    res.status(201).json({ ok: true });
  });

  app.delete('/api/admin/moderators/:uid', requireOwner, (req, res) => {
    const targetUid = sanitizeId(req.params.uid);
    const target = db.prepare('SELECT * FROM users WHERE uid = ?').get(targetUid);
    if (target?.isOwner) {
      res.status(400).json({ error: 'No puedes revocar al administrador propietario principal.' });
      return;
    }
    db.prepare('DELETE FROM admins WHERE uid = ?').run(targetUid);
    db.prepare('UPDATE users SET role = ?, updatedAt = ? WHERE uid = ?').run(
      'user',
      Date.now(),
      targetUid
    );
    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      'Moderador Secundario Revocado',
      'warning',
      `Se revocó acceso administrativo a ${target?.email || targetUid}.`
    );
    res.json({ ok: true });
  });

  // ===========================================================================
  // ADMIN DIRECT PUBLISH MODULE (BYPASSES MODERATION & E-KYC — ADMIN RBAC ONLY)
  // ===========================================================================
  const isSafePublicLinkOrPath = (raw) => {
    if (!raw || typeof raw !== 'string') return false;
    const trimmed = raw.trim();
    if (!trimmed) return false;
    if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  };

  const isSafeMediaRef = (raw) => {
    if (!raw || typeof raw !== 'string') return false;
    const trimmed = raw.trim();
    return trimmed.startsWith('/uploads/public/') || trimmed.startsWith('data:image/');
  };

  app.get('/api/admin/users', requireAdmin, (_req, res) => {
    const rows = db
      .prepare(
        'SELECT uid, email, displayName, role, isOwner, createdAt FROM users ORDER BY createdAt DESC LIMIT 200'
      )
      .all();
    res.json({
      users: rows.map((u) => ({
        uid: u.uid,
        email: u.email,
        displayName: u.displayName,
        role: u.role,
        isOwner: Boolean(u.isOwner),
        createdAt: Number(u.createdAt) || Date.now(),
      })),
    });
  });

  app.post('/api/admin/direct-profile', requireAdmin, (req, res) => {
    const body = req.body || {};
    const now = Date.now();

    // 1. Validate mandatory minimum age >= 18
    const parsedAge = Number(body.age);
    if (!Number.isFinite(parsedAge) || parsedAge < 18 || parsedAge > 80) {
      res.status(400).json({ error: 'La edad debe ser obligatoriamente igual o mayor a 18 años.' });
      return;
    }

    const name = clampString(body.name, 80);
    const title = clampString(body.title, 160);
    const description = clampString(body.description, 2500);
    const resolvedAdminGeo = resolveChileLocation(
      body.region || 'los-lagos',
      body.comuna || 'Castro (Chiloé)'
    );
    const region = clampString(resolvedAdminGeo.regionName, 80);
    const regionSlug = clampString(resolvedAdminGeo.regionSlug, 60);
    const comuna = clampString(resolvedAdminGeo.cityName, 80);
    const citySlug = clampString(resolvedAdminGeo.citySlug, 80);
    const isTouring = body.isTouring ? 1 : 0;
    const touringUntil =
      isTouring && body.touringUntil ? clampString(body.touringUntil, 40) : null;
    const category = clampString(body.category || 'elite', 60);
    const phone = clampString(body.phone || '', 40);
    const whatsappDigits = String(body.whatsapp || phone).replace(/\D/g, '').slice(0, 20);
    const schedule = clampString(body.schedule || 'Lunes a Domingo 10:00 a 22:00 hrs', 120);

    if (name.length < 2) {
      res.status(400).json({ error: 'Ingresa un nombre artístico válido (mínimo 2 caracteres).' });
      return;
    }
    if (title.length < 4) {
      res.status(400).json({ error: 'Ingresa un titular breve para el perfil.' });
      return;
    }
    if (description.length < 10) {
      res.status(400).json({ error: 'Ingresa una descripción de al menos 10 caracteres.' });
      return;
    }

    const rawPhotos = Array.isArray(body.photos) ? body.photos.filter(isSafeMediaRef).slice(0, 8) : [];
    const rawThumbs = Array.isArray(body.thumbPhotos)
      ? body.thumbPhotos.filter(isSafeMediaRef).slice(0, 8)
      : rawPhotos;
    if (rawPhotos.length === 0) {
      res.status(400).json({ error: 'Debes subir al menos 1 fotografía para publicar el perfil.' });
      return;
    }

    const videoUrl =
      typeof body.videoUrl === 'string' && body.videoUrl.startsWith('/uploads/public/')
        ? clampString(body.videoUrl, 300)
        : null;
    const videoStoragePath =
      videoUrl && typeof body.videoStoragePath === 'string'
        ? clampString(body.videoStoragePath, 300)
        : null;

    // 2. Resolve or create owner account (always verified immediately)
    let ownerId = req.user.uid;
    let createdCredentials = null;
    const accountMode = body.accountMode === 'create' || body.createAccount === true
      ? 'create'
      : body.accountMode === 'existing'
      ? 'existing'
      : 'admin';

    if (accountMode === 'create') {
      const acc = body.account || {};
      const email = clampString(acc.email || body.accountEmail, 254).toLowerCase();
      const password = String(acc.password || body.accountPassword || '');
      const displayName = clampString(acc.displayName || body.accountDisplayName || name, 80);

      if (!email.includes('@') || email.length < 5) {
        res.status(400).json({ error: 'Ingresa un correo electrónico válido para la nueva cuenta.' });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ error: 'La contraseña de la nueva cuenta debe tener al menos 6 caracteres.' });
        return;
      }

      const existingUser = db.prepare('SELECT uid FROM users WHERE email = ?').get(email);
      if (existingUser) {
        res.status(409).json({
          error: 'Ese correo ya tiene una cuenta registrada. Elige "Cuenta existente" o usa otro correo.',
        });
        return;
      }

      const newUid = generateSafeId('usr');
      const passwordHash = bcrypt.hashSync(password, 10);
      db.prepare(
        `INSERT INTO users (uid, email, passwordHash, displayName, role, isOwner, email_verified, favoritesJson, createdAt, updatedAt)
         VALUES (?, ?, ?, ?, 'user', 0, 1, '[]', ?, ?)`
      ).run(newUid, email, passwordHash, displayName, now, now);

      ownerId = newUid;
      createdCredentials = {
        uid: newUid,
        email,
        password,
        displayName,
      };
    } else if (accountMode === 'existing' && body.ownerUid) {
      const targetUid = sanitizeId(body.ownerUid);
      const foundUser = db.prepare('SELECT uid FROM users WHERE uid = ?').get(targetUid);
      if (!foundUser) {
        res.status(404).json({ error: 'La cuenta seleccionada no existe.' });
        return;
      }
      ownerId = foundUser.uid;
    }

    // 3. Direct active listing insert (status = 'active', created_by_admin = 1, kyc_bypass_admin = 1)
    const listingId = sanitizeId(body.listingId || generateSafeId('ad')) || generateSafeId('ad');
    const isVerified = body.isVerified !== false;
    const isVIP = Boolean(body.isVIP);
    const isTop = Boolean(body.isTop);
    const isElite = Boolean(body.isElite);
    const tier = isElite
      ? 'elite'
      : isVIP
      ? 'vip'
      : isTop
      ? 'top'
      : body.tier && ['standard', 'featured', 'top', 'vip', 'elite'].includes(body.tier)
      ? body.tier
      : 'standard';
    const planId = isVIP || isElite ? 'vip_top' : isTop ? 'destacado' : 'basic';
    const durationDays = Math.min(365, Math.max(1, Number(body.durationDays) || 30));
    const expiresAt = now + durationDays * 24 * 60 * 60 * 1000;
    const availableTodayUntil = body.availableToday ? now + 6 * 60 * 60 * 1000 : 0;
    const services = Array.isArray(body.services)
      ? body.services.map((s) => clampString(s, 80)).filter(Boolean).slice(0, 20)
      : [];
    const tags = Array.isArray(body.tags)
      ? body.tags.map((t) => clampString(t, 60)).filter(Boolean).slice(0, 10)
      : [];
    const hourlyRateCLP = Math.max(0, Math.min(5000000, Number(body.hourlyRateCLP) || 0));
    const halfHourRateCLP =
      body.halfHourRateCLP !== undefined && body.halfHourRateCLP !== ''
        ? Math.max(0, Math.min(5000000, Number(body.halfHourRateCLP) || 0))
        : null;
    const providerType = body.providerType === 'agencia' ? 'agencia' : 'independiente';
    const nationality = clampString(body.nationality || 'Chilena', 60);
    const includesPlace = body.includesPlace !== false ? 1 : 0;
    const doesHomeDelivery = body.doesHomeDelivery ? 1 : 0;
    const publishedAt = new Date(now).toISOString().split('T')[0];

    db.prepare(
      `INSERT INTO listings (
        id, ownerId, name, age, birthDate, category, tier, tagsJson, providerType, agencyName,
        region, region_slug, comuna, city_slug, is_touring, touring_until, title, description, photosJson, thumbPhotosJson, videoUrl, videoStoragePath,
        phone, whatsapp, hourlyRateCLP, halfHourRateCLP, rateUSD, servicesJson, whatTheyOfferDetailsJson,
        nationality, heightCm, hairColor, includesPlace, doesHomeDelivery, isVerified, verifiedAt,
        isVIP, isTop, isElite, planId, viewsCount, whatsappClicks, rating, reviewsCount, schedule,
        publishedAt, bumpedAt, availableTodayUntil, expiresAt, pendingChangesJson, renewalRequestJson,
        status, rejectionReason, created_by_admin, kyc_bypass_admin, createdAt, updatedAt
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, 0, 0, 5.0, 0, ?,
        ?, ?, ?, ?, NULL, NULL,
        'active', NULL, 1, 1, ?, ?
      )`
    ).run(
      listingId,
      ownerId,
      name,
      Math.floor(parsedAge),
      null,
      category,
      tier,
      JSON.stringify(tags),
      providerType,
      body.agencyName ? clampString(body.agencyName, 100) : null,
      region,
      regionSlug,
      comuna,
      citySlug,
      isTouring,
      touringUntil,
      title,
      description,
      JSON.stringify(rawPhotos),
      JSON.stringify(rawThumbs),
      videoUrl,
      videoStoragePath,
      phone || `+${whatsappDigits}`,
      whatsappDigits || phone.replace(/\D/g, ''),
      hourlyRateCLP,
      halfHourRateCLP,
      null,
      JSON.stringify(services),
      null,
      nationality,
      null,
      null,
      includesPlace,
      doesHomeDelivery,
      isVerified ? 1 : 0,
      isVerified ? now : null,
      isVIP ? 1 : 0,
      isTop ? 1 : 0,
      isElite ? 1 : 0,
      planId,
      schedule,
      publishedAt,
      now,
      availableTodayUntil,
      expiresAt,
      now,
      now
    );

    const createdRow = db.prepare('SELECT * FROM listings WHERE id = ?').get(listingId);

    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      'Publicación Directa Admin',
      'success',
      `Perfil "${name}" (${comuna}, ${durationDays}d) publicado directo sin aprobación${
        createdCredentials ? ` + cuenta creada (${createdCredentials.email})` : ''
      }.`
    );

    res.status(201).json({
      id: listingId,
      listing: mapListingRow(createdRow),
      createdCredentials,
    });
  });

  app.patch('/api/admin/direct-profile/:id', requireAdmin, (req, res) => {
    const id = sanitizeId(req.params.id);
    const existing = db.prepare('SELECT * FROM listings WHERE id = ?').get(id);
    if (!existing) {
      res.status(404).json({ error: 'Perfil no encontrado.' });
      return;
    }

    const body = req.body || {};
    const now = Date.now();

    let nextAge = Number(existing.age);
    if (body.age !== undefined) {
      const parsedAge = Number(body.age);
      if (!Number.isFinite(parsedAge) || parsedAge < 18 || parsedAge > 80) {
        res.status(400).json({ error: 'La edad debe ser mayor o igual a 18 años.' });
        return;
      }
      nextAge = Math.floor(parsedAge);
    }

    const nextName = body.name !== undefined ? clampString(body.name, 80) : existing.name;
    const nextTitle = body.title !== undefined ? clampString(body.title, 160) : existing.title;
    const nextDesc =
      body.description !== undefined ? clampString(body.description, 2500) : existing.description;
    const rawNextRegion = body.region !== undefined ? clampString(body.region, 80) : existing.region;
    const rawNextComuna = body.comuna !== undefined ? clampString(body.comuna, 80) : existing.comuna;
    const resolvedPatchGeo = resolveChileLocation(rawNextRegion, rawNextComuna);
    const nextRegion = clampString(resolvedPatchGeo.regionName, 80);
    const nextRegionSlug = clampString(resolvedPatchGeo.regionSlug, 60);
    const nextComuna = clampString(resolvedPatchGeo.cityName, 80);
    const nextCitySlug = clampString(resolvedPatchGeo.citySlug, 80);
    const nextIsTouring =
      body.isTouring !== undefined ? (body.isTouring ? 1 : 0) : existing.is_touring ? 1 : 0;
    const nextTouringUntil = nextIsTouring
      ? body.touringUntil !== undefined
        ? body.touringUntil
          ? clampString(body.touringUntil, 40)
          : null
        : existing.touring_until || null
      : null;
    const nextCategory =
      body.category !== undefined ? clampString(body.category, 60) : existing.category;
    const nextPhone = body.phone !== undefined ? clampString(body.phone, 40) : existing.phone;
    const nextWhatsapp =
      body.whatsapp !== undefined
        ? String(body.whatsapp).replace(/\D/g, '').slice(0, 20)
        : existing.whatsapp;
    const nextSchedule =
      body.schedule !== undefined ? clampString(body.schedule, 120) : existing.schedule;
    const nextHourly =
      body.hourlyRateCLP !== undefined
        ? Math.max(0, Math.min(5000000, Number(body.hourlyRateCLP) || 0))
        : existing.hourlyRateCLP;
    const nextHalfHour =
      body.halfHourRateCLP !== undefined
        ? body.halfHourRateCLP === null || body.halfHourRateCLP === ''
          ? null
          : Math.max(0, Math.min(5000000, Number(body.halfHourRateCLP) || 0))
        : existing.halfHourRateCLP;
    const nextProviderType =
      body.providerType !== undefined
        ? body.providerType === 'agencia'
          ? 'agencia'
          : 'independiente'
        : existing.providerType;
    const nextNationality =
      body.nationality !== undefined ? clampString(body.nationality, 60) : existing.nationality;
    const nextIncludesPlace =
      body.includesPlace !== undefined ? (body.includesPlace ? 1 : 0) : existing.includesPlace;
    const nextDoesHomeDelivery =
      body.doesHomeDelivery !== undefined
        ? body.doesHomeDelivery
          ? 1
          : 0
        : existing.doesHomeDelivery;

    const nextPhotosJson = Array.isArray(body.photos)
      ? JSON.stringify(body.photos.filter(isSafeMediaRef).slice(0, 8))
      : existing.photosJson;
    const nextThumbsJson = Array.isArray(body.thumbPhotos)
      ? JSON.stringify(body.thumbPhotos.filter(isSafeMediaRef).slice(0, 8))
      : Array.isArray(body.photos)
      ? nextPhotosJson
      : existing.thumbPhotosJson;

    const nextServicesJson = Array.isArray(body.services)
      ? JSON.stringify(body.services.map((s) => clampString(s, 80)).filter(Boolean).slice(0, 20))
      : existing.servicesJson;
    const nextTagsJson = Array.isArray(body.tags)
      ? JSON.stringify(body.tags.map((t) => clampString(t, 60)).filter(Boolean).slice(0, 10))
      : existing.tagsJson;

    let nextVideoUrl = existing.videoUrl;
    let nextVideoStoragePath = existing.videoStoragePath;
    if (body.videoUrl === null || body.videoUrl === '') {
      nextVideoUrl = null;
      nextVideoStoragePath = null;
    } else if (typeof body.videoUrl === 'string' && body.videoUrl.startsWith('/uploads/public/')) {
      nextVideoUrl = clampString(body.videoUrl, 300);
      nextVideoStoragePath =
        typeof body.videoStoragePath === 'string'
          ? clampString(body.videoStoragePath, 300)
          : existing.videoStoragePath;
    }

    const nextIsVerified =
      body.isVerified !== undefined ? (body.isVerified ? 1 : 0) : existing.isVerified;
    const nextIsVIP = body.isVIP !== undefined ? (body.isVIP ? 1 : 0) : existing.isVIP;
    const nextIsTop = body.isTop !== undefined ? (body.isTop ? 1 : 0) : existing.isTop;
    const nextIsElite = body.isElite !== undefined ? (body.isElite ? 1 : 0) : existing.isElite;
    const nextTier = nextIsElite
      ? 'elite'
      : nextIsVIP
      ? 'vip'
      : nextIsTop
      ? 'top'
      : body.tier && ['standard', 'featured', 'top', 'vip', 'elite'].includes(body.tier)
      ? body.tier
      : existing.tier || 'standard';

    let nextStatus = existing.status;
    if (
      typeof body.status === 'string' &&
      ['active', 'paused', 'pending', 'rejected', 'expired'].includes(body.status)
    ) {
      nextStatus = body.status;
    }

    let nextExpiresAt = existing.expiresAt;
    if (body.extendDays !== undefined) {
      const days = Math.min(365, Math.max(1, Number(body.extendDays) || 30));
      const baseMs = Math.max(now, Number(existing.expiresAt) || now);
      nextExpiresAt = baseMs + days * 24 * 60 * 60 * 1000;
      if (nextStatus === 'expired') nextStatus = 'active';
    } else if (body.durationDays !== undefined) {
      const days = Math.min(365, Math.max(1, Number(body.durationDays) || 30));
      nextExpiresAt = now + days * 24 * 60 * 60 * 1000;
    } else if (body.expiresAt !== undefined) {
      nextExpiresAt = Number(body.expiresAt) || existing.expiresAt;
    }

    let nextAvailableTodayUntil = existing.availableTodayUntil;
    if (body.availableToday === true) {
      nextAvailableTodayUntil = now + 6 * 60 * 60 * 1000;
    } else if (body.availableToday === false) {
      nextAvailableTodayUntil = 0;
    }

    const nextBumpedAt = body.bumpNow ? now : existing.bumpedAt;

    db.prepare(
      `UPDATE listings SET
        name = ?, age = ?, category = ?, tier = ?, tagsJson = ?, providerType = ?,
        region = ?, region_slug = ?, comuna = ?, city_slug = ?, is_touring = ?, touring_until = ?, title = ?, description = ?, photosJson = ?, thumbPhotosJson = ?,
        videoUrl = ?, videoStoragePath = ?, phone = ?, whatsapp = ?,
        hourlyRateCLP = ?, halfHourRateCLP = ?, servicesJson = ?, nationality = ?,
        includesPlace = ?, doesHomeDelivery = ?, isVerified = ?, verifiedAt = ?,
        isVIP = ?, isTop = ?, isElite = ?, schedule = ?, bumpedAt = ?,
        availableTodayUntil = ?, expiresAt = ?, status = ?, pendingChangesJson = NULL, updatedAt = ?
       WHERE id = ?`
    ).run(
      nextName,
      nextAge,
      nextCategory,
      nextTier,
      nextTagsJson,
      nextProviderType,
      nextRegion,
      nextRegionSlug,
      nextComuna,
      nextCitySlug,
      nextIsTouring,
      nextTouringUntil,
      nextTitle,
      nextDesc,
      nextPhotosJson,
      nextThumbsJson,
      nextVideoUrl,
      nextVideoStoragePath,
      nextPhone,
      nextWhatsapp,
      nextHourly,
      nextHalfHour,
      nextServicesJson,
      nextNationality,
      nextIncludesPlace,
      nextDoesHomeDelivery,
      nextIsVerified,
      nextIsVerified ? existing.verifiedAt || now : null,
      nextIsVIP,
      nextIsTop,
      nextIsElite,
      nextSchedule,
      nextBumpedAt,
      nextAvailableTodayUntil,
      nextExpiresAt,
      nextStatus,
      now,
      id
    );

    const updated = db.prepare('SELECT * FROM listings WHERE id = ?').get(id);

    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      'Edición Directa Admin',
      'info',
      `Perfil "${nextName}" (${id}) actualizado al instante sin re-moderación.`
    );

    res.json({ ok: true, listing: mapListingRow(updated) });
  });

  app.post('/api/admin/direct-content', requireAdmin, (req, res) => {
    const body = req.body || {};
    const contentType = String(body.contentType || '').trim();
    const now = Date.now();
    const dateLabel = new Date(now).toLocaleDateString('es-CL');

    if (contentType === 'story_916') {
      const label = clampString(body.label || 'Chiloé VIP', 40);
      const caption = clampString(body.caption || '', 260);
      const listingId = body.listingId ? sanitizeId(body.listingId) : null;
      const imageUrl = isSafeMediaRef(body.imageUrl) ? clampString(body.imageUrl, 300) : null;
      const videoUrl =
        typeof body.videoUrl === 'string' && body.videoUrl.startsWith('/uploads/public/')
          ? clampString(body.videoUrl, 300)
          : null;
      const linkUrl = isSafePublicLinkOrPath(body.linkUrl) ? clampString(body.linkUrl, 300) : null;

      if (!imageUrl && !videoUrl) {
        res.status(400).json({ error: 'Sube una fotografía o un video MP4/WebM para la Story 9:16.' });
        return;
      }

      const id = generateSafeId('story916');
      db.prepare(
        `INSERT INTO admin_stories (id, listingId, label, caption, imageUrl, videoUrl, linkUrl, createdBy, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, listingId, label, caption || label, imageUrl, videoUrl, linkUrl, req.user.email, now);

      const created = db.prepare('SELECT * FROM admin_stories WHERE id = ?').get(id);
      writeSecurityLogEntry(
        req.user.uid,
        req.user.email,
        'Contenido Directo Admin',
        'success',
        `Story 9:16 "${label}" publicada directo en portada.`
      );
      res.status(201).json({ ok: true, story: mapAdminStoryRow(created) });
      return;
    }

    if (contentType === 'banner_slide') {
      const slotKey = sanitizeId(body.slotKey || 'slide_1_vip');
      const allowedBannerSlots = new Set([
        'slide_1_vip',
        'slide_2_motels',
        'slide_3_masajes',
        'slide_4_video',
      ]);
      if (!allowedBannerSlots.has(slotKey)) {
        res.status(400).json({ error: 'Lámina de banner inválida (elige lámina 1 a 4).' });
        return;
      }

      const existing = db.prepare('SELECT * FROM site_media_slots WHERE slotKey = ?').get(slotKey);
      const videoUrl =
        body.videoUrl === ''
          ? ''
          : typeof body.videoUrl === 'string' && body.videoUrl.startsWith('/uploads/public/site-media/')
          ? clampString(body.videoUrl, 300)
          : existing?.videoUrl || '';
      const imageUrl =
        body.imageUrl === ''
          ? null
          : isSafeMediaRef(body.imageUrl)
          ? clampString(body.imageUrl, 300)
          : existing?.imageUrl || null;
      const title =
        body.title !== undefined ? clampString(body.title, 120) || null : existing?.title || null;
      const subtitle =
        body.subtitle !== undefined
          ? clampString(body.subtitle, 240) || null
          : existing?.subtitle || null;
      const linkUrl =
        body.linkUrl === ''
          ? null
          : isSafePublicLinkOrPath(body.linkUrl)
          ? clampString(body.linkUrl, 300)
          : existing?.linkUrl || null;

      if (!videoUrl && !imageUrl && !title) {
        res.status(400).json({ error: 'Sube una foto/video o ingresa un título para actualizar la lámina.' });
        return;
      }

      const storagePath = videoUrl
        ? `public/site-media/${path.basename(videoUrl)}`
        : existing?.storagePath || '';

      db.prepare(
        `INSERT INTO site_media_slots (slotKey, videoUrl, storagePath, imageUrl, title, subtitle, linkUrl, updatedBy, updatedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(slotKey) DO UPDATE SET
           videoUrl = excluded.videoUrl,
           storagePath = excluded.storagePath,
           imageUrl = excluded.imageUrl,
           title = excluded.title,
           subtitle = excluded.subtitle,
           linkUrl = excluded.linkUrl,
           updatedBy = excluded.updatedBy,
           updatedAt = excluded.updatedAt`
      ).run(slotKey, videoUrl, storagePath, imageUrl, title, subtitle, linkUrl, req.user.email, now);

      writeSecurityLogEntry(
        req.user.uid,
        req.user.email,
        'Contenido Directo Admin',
        'success',
        `Banner panorámico "${slotKey}" actualizado directamente por administración.`
      );
      res.status(201).json({ ok: true, slotKey, videoUrl, imageUrl, title, subtitle, linkUrl });
      return;
    }

    if (contentType === 'forum_topic') {
      const title = clampString(body.title, 150);
      const content = clampString(body.content, 3000);
      const comuna = clampString(body.comuna || 'Castro', 80);
      const allowedCats = ['experiencias', 'seguridad', 'preguntas', 'lista_negra'];
      const category = allowedCats.includes(body.category) ? body.category : 'seguridad';
      const isPinned = body.isPinned !== false ? 1 : 0;
      const author = clampString(body.author || req.user.displayName || 'Administración RelaxChiloé', 80);

      if (title.length < 4 || content.length < 10) {
        res.status(400).json({ error: 'Ingresa un título (mín. 4) y contenido (mín. 10) para el tema del foro.' });
        return;
      }

      const id = generateSafeId('topic');
      db.prepare(
        `INSERT INTO forum_topics (
          id, authorId, author, title, category, comuna, content,
          repliesCount, viewsCount, lastActivity, isPinned, status, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 1, 'Recién publicado', ?, 'visible', ?, ?)`
      ).run(id, req.user.uid, author, title, category, comuna, content, isPinned, now, now);

      const created = db.prepare('SELECT * FROM forum_topics WHERE id = ?').get(id);
      writeSecurityLogEntry(
        req.user.uid,
        req.user.email,
        'Contenido Directo Admin',
        'success',
        `Tema de foro "${title}" publicado directo${isPinned ? ' y fijado' : ''}.`
      );
      res.status(201).json({ ok: true, topic: mapTopicRow(created) });
      return;
    }

    if (contentType === 'relato') {
      const title = clampString(body.title, 150);
      const content = clampString(body.content, 8000);
      const comuna = clampString(body.comuna || 'Castro', 80);
      const author = clampString(body.author || req.user.displayName || 'Editorial RelaxChiloé', 80);
      const excerpt = clampString(body.excerpt || content.slice(0, 170), 220);
      const tags = Array.isArray(body.tags)
        ? body.tags.map((t) => clampString(t, 40)).filter(Boolean).slice(0, 6)
        : ['Chiloé', comuna];

      if (title.length < 4 || content.length < 20) {
        res.status(400).json({ error: 'Ingresa un título (mín. 4) y relato (mín. 20 caracteres).' });
        return;
      }

      const id = generateSafeId('story');
      db.prepare(
        `INSERT INTO stories (
          id, authorId, author, title, comuna, date, readsCount, likesCount,
          excerpt, content, tagsJson, status, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, 1, 0, ?, ?, ?, 'published', ?, ?)`
      ).run(id, req.user.uid, author, title, comuna, dateLabel, excerpt, content, JSON.stringify(tags), now, now);

      const created = db.prepare('SELECT * FROM stories WHERE id = ?').get(id);
      writeSecurityLogEntry(
        req.user.uid,
        req.user.email,
        'Contenido Directo Admin',
        'success',
        `Relato "${title}" publicado directo en portada de Relatos.`
      );
      res.status(201).json({ ok: true, relato: mapStoryRow(created) });
      return;
    }

    res.status(400).json({ error: 'Tipo de contenido directo inválido.' });
  });

  app.delete('/api/admin/direct-stories/:id', requireAdmin, (req, res) => {
    const id = sanitizeId(req.params.id);
    const existing = db.prepare('SELECT label FROM admin_stories WHERE id = ?').get(id);
    if (!existing) {
      res.status(404).json({ error: 'Story no encontrada.' });
      return;
    }
    db.prepare('DELETE FROM admin_stories WHERE id = ?').run(id);
    writeSecurityLogEntry(
      req.user.uid,
      req.user.email,
      'Contenido Directo Admin',
      'warning',
      `Story 9:16 "${existing.label}" eliminada.`
    );
    res.json({ ok: true });
  });

  // Unknown API routes return clean JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint de API no encontrado.' });
  });

  // Production: serve Vite build (../dist) with immutable asset cache + lightweight SSR SEO injection
  if (serveProductionStatic && fs.existsSync(DIST_DIR)) {
    const distAssetsDir = path.join(DIST_DIR, 'assets');
    if (fs.existsSync(distAssetsDir)) {
      app.use(
        '/assets',
        express.static(distAssetsDir, {
          dotfiles: 'deny',
          index: false,
          maxAge: '365d',
          immutable: true,
        })
      );
    }

    app.use(
      express.static(DIST_DIR, {
        dotfiles: 'deny',
        index: false,
        maxAge: '1h',
      })
    );

    const distIndexPath = path.join(DIST_DIR, 'index.html');
    const cachedTemplate = fs.existsSync(distIndexPath)
      ? fs.readFileSync(distIndexPath, 'utf-8')
      : null;

    app.get('*', (req, res) => {
      const template = cachedTemplate || fs.readFileSync(distIndexPath, 'utf-8');
      const seo = resolveSeoRoute(req.path);
      if (seo.xRobotsHeader) {
        res.setHeader('X-Robots-Tag', seo.xRobotsHeader);
      }
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
      const html = injectSeoIntoHtml(template, seo);
      res.status(seo.status).type('text/html; charset=utf-8').send(html);
    });
  }

  return app;
}

// Start standalone Express server when executed directly (`node server/index.js` / `npm start`)
const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectExecution) {
  const PORT = Number(process.env.PORT || 4000);
  startCronJobs();
  const app = createApp({ serveProductionStatic: true });
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RelaxChiloé server running on http://0.0.0.0:${PORT}`);
  });
}
