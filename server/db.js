import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import { clampString, formatChileDateTime, generateSafeId } from './chileValidation.js';
import { resolveChileLocation } from '../shared/chileLocations.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const ROOT_DIR = path.resolve(__dirname, '..');
export const DATA_DIR = path.join(ROOT_DIR, 'data');
export const DB_PATH = path.join(DATA_DIR, 'relaxchiloe.db');

fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Initialize all 11 tables automatically if they do not exist
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    uid TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    passwordHash TEXT NOT NULL,
    displayName TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    isOwner INTEGER NOT NULL DEFAULT 0,
    favoritesJson TEXT NOT NULL DEFAULT '[]',
    createdAt INTEGER NOT NULL,
    updatedAt INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admins (
    uid TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    grantedBy TEXT NOT NULL,
    createdAt INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS listings (
    id TEXT PRIMARY KEY,
    ownerId TEXT NOT NULL,
    name TEXT NOT NULL,
    age INTEGER NOT NULL,
    birthDate TEXT,
    category TEXT NOT NULL,
    tier TEXT,
    tagsJson TEXT,
    providerType TEXT NOT NULL DEFAULT 'independiente',
    agencyName TEXT,
    region TEXT NOT NULL,
    comuna TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    photosJson TEXT NOT NULL DEFAULT '[]',
    thumbPhotosJson TEXT,
    videoUrl TEXT,
    videoStoragePath TEXT,
    phone TEXT NOT NULL,
    whatsapp TEXT NOT NULL,
    hourlyRateCLP INTEGER NOT NULL DEFAULT 0,
    halfHourRateCLP INTEGER,
    rateUSD INTEGER,
    servicesJson TEXT NOT NULL DEFAULT '[]',
    whatTheyOfferDetailsJson TEXT,
    nationality TEXT NOT NULL DEFAULT 'Chilena',
    heightCm INTEGER,
    hairColor TEXT,
    includesPlace INTEGER NOT NULL DEFAULT 1,
    doesHomeDelivery INTEGER NOT NULL DEFAULT 0,
    isVerified INTEGER NOT NULL DEFAULT 0,
    verifiedAt INTEGER,
    isVIP INTEGER NOT NULL DEFAULT 0,
    isTop INTEGER NOT NULL DEFAULT 0,
    isElite INTEGER NOT NULL DEFAULT 0,
    planId TEXT DEFAULT 'basic',
    viewsCount INTEGER NOT NULL DEFAULT 0,
    whatsappClicks INTEGER NOT NULL DEFAULT 0,
    rating REAL NOT NULL DEFAULT 5.0,
    reviewsCount INTEGER NOT NULL DEFAULT 0,
    schedule TEXT NOT NULL,
    publishedAt TEXT NOT NULL,
    bumpedAt INTEGER,
    availableTodayUntil INTEGER,
    expiresAt INTEGER,
    pendingChangesJson TEXT,
    renewalRequestJson TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    rejectionReason TEXT,
    createdAt INTEGER NOT NULL,
    updatedAt INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_listings_status ON listings(status);
  CREATE INDEX IF NOT EXISTS idx_listings_owner ON listings(ownerId);

  CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    listingId TEXT NOT NULL,
    authorId TEXT NOT NULL,
    author TEXT NOT NULL,
    rating INTEGER NOT NULL,
    date TEXT NOT NULL,
    comment TEXT NOT NULL,
    verifiedEncounter INTEGER NOT NULL DEFAULT 1,
    replyFromAdvertiser TEXT,
    status TEXT NOT NULL DEFAULT 'visible',
    createdAt INTEGER NOT NULL,
    updatedAt INTEGER NOT NULL,
    UNIQUE(listingId, authorId)
  );

  CREATE INDEX IF NOT EXISTS idx_reviews_listing ON reviews(listingId);

  CREATE TABLE IF NOT EXISTS kyc_verifications (
    listingId TEXT PRIMARY KEY,
    ownerId TEXT NOT NULL,
    ownerEmail TEXT NOT NULL,
    advertiserName TEXT NOT NULL,
    legalFullName TEXT,
    birthDate TEXT,
    advertiserRUT TEXT NOT NULL,
    idDocumentData TEXT,
    idDocumentBackData TEXT,
    selfieLivenessData TEXT,
    paymentProofData TEXT,
    paymentRefNumber TEXT,
    paymentAmountCLP INTEGER,
    planId TEXT NOT NULL DEFAULT 'basic',
    acceptedLegalAdult INTEGER NOT NULL DEFAULT 1,
    acceptedConsentContent INTEGER NOT NULL DEFAULT 1,
    acceptedNeutralPlatform INTEGER NOT NULL DEFAULT 1,
    termsVersion TEXT,
    kycStatus TEXT NOT NULL DEFAULT 'pending',
    reviewNotes TEXT,
    createdAt INTEGER NOT NULL,
    updatedAt INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY,
    listingId TEXT NOT NULL,
    listingName TEXT NOT NULL,
    reporterId TEXT NOT NULL,
    targetType TEXT NOT NULL DEFAULT 'listing',
    reason TEXT NOT NULL,
    details TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    adminNote TEXT,
    createdAt INTEGER NOT NULL,
    updatedAt INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS site_media_slots (
    slotKey TEXT PRIMARY KEY,
    videoUrl TEXT NOT NULL,
    storagePath TEXT NOT NULL,
    updatedBy TEXT,
    updatedAt INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS motels (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    comuna TEXT NOT NULL,
    region TEXT NOT NULL DEFAULT 'chiloe',
    address TEXT NOT NULL,
    price3HoursCLP INTEGER NOT NULL DEFAULT 0,
    priceOvernightCLP INTEGER NOT NULL DEFAULT 0,
    rating REAL NOT NULL DEFAULT 4.9,
    phone TEXT NOT NULL,
    whatsapp TEXT,
    website TEXT,
    featuresJson TEXT NOT NULL DEFAULT '[]',
    photo TEXT NOT NULL,
    discretionLevel TEXT NOT NULL DEFAULT 'Máxima',
    active INTEGER NOT NULL DEFAULT 1,
    authorizationConfirmed INTEGER NOT NULL DEFAULT 0,
    authorizedBy TEXT NOT NULL,
    createdAt INTEGER NOT NULL,
    updatedAt INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS forum_topics (
    id TEXT PRIMARY KEY,
    authorId TEXT NOT NULL,
    author TEXT NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    comuna TEXT NOT NULL,
    content TEXT NOT NULL,
    repliesCount INTEGER NOT NULL DEFAULT 0,
    viewsCount INTEGER NOT NULL DEFAULT 1,
    lastActivity TEXT NOT NULL,
    isPinned INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'visible',
    createdAt INTEGER NOT NULL,
    updatedAt INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS forum_replies (
    id TEXT PRIMARY KEY,
    topicId TEXT NOT NULL,
    authorId TEXT NOT NULL,
    author TEXT NOT NULL,
    content TEXT NOT NULL,
    date TEXT NOT NULL,
    isModerator INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'visible',
    createdAt INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_forum_replies_topic ON forum_replies(topicId);

  CREATE TABLE IF NOT EXISTS stories (
    id TEXT PRIMARY KEY,
    authorId TEXT NOT NULL,
    author TEXT NOT NULL,
    title TEXT NOT NULL,
    comuna TEXT NOT NULL,
    date TEXT NOT NULL,
    readsCount INTEGER NOT NULL DEFAULT 1,
    likesCount INTEGER NOT NULL DEFAULT 0,
    excerpt TEXT NOT NULL,
    content TEXT NOT NULL,
    tagsJson TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'published',
    createdAt INTEGER NOT NULL,
    updatedAt INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS security_logs (
    id TEXT PRIMARY KEY,
    actorUid TEXT NOT NULL,
    actorEmail TEXT NOT NULL,
    event TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'info',
    details TEXT NOT NULL,
    timestamp TEXT NOT NULL,
    createdAt INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_stories (
    id TEXT PRIMARY KEY,
    listingId TEXT,
    label TEXT NOT NULL,
    caption TEXT NOT NULL,
    imageUrl TEXT,
    videoUrl TEXT,
    linkUrl TEXT,
    createdBy TEXT NOT NULL,
    createdAt INTEGER NOT NULL
  );
`);

// Idempotent column migrations for existing SQLite databases
const listingColumns = new Set(
  db
    .prepare('PRAGMA table_info(listings)')
    .all()
    .map((c) => c.name)
);
if (!listingColumns.has('videoUrl')) {
  db.exec('ALTER TABLE listings ADD COLUMN videoUrl TEXT');
}
if (!listingColumns.has('videoStoragePath')) {
  db.exec('ALTER TABLE listings ADD COLUMN videoStoragePath TEXT');
}
if (!listingColumns.has('created_by_admin')) {
  db.exec('ALTER TABLE listings ADD COLUMN created_by_admin INTEGER NOT NULL DEFAULT 0');
}
if (!listingColumns.has('kyc_bypass_admin')) {
  db.exec('ALTER TABLE listings ADD COLUMN kyc_bypass_admin INTEGER NOT NULL DEFAULT 0');
}
if (!listingColumns.has('region_slug')) {
  db.exec('ALTER TABLE listings ADD COLUMN region_slug TEXT');
}
if (!listingColumns.has('city_slug')) {
  db.exec('ALTER TABLE listings ADD COLUMN city_slug TEXT');
}
if (!listingColumns.has('is_touring')) {
  db.exec('ALTER TABLE listings ADD COLUMN is_touring INTEGER NOT NULL DEFAULT 0');
}
if (!listingColumns.has('touring_until')) {
  db.exec('ALTER TABLE listings ADD COLUMN touring_until TEXT');
}

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_listings_region_slug ON listings(region_slug);
  CREATE INDEX IF NOT EXISTS idx_listings_city_slug ON listings(city_slug);
`);

// Safe, non-destructive backfill for existing profiles (never deletes or alters photos/contact/status)
{
  const rowsNeedingGeo = db
    .prepare(
      `SELECT id, region, comuna, region_slug, city_slug
       FROM listings
       WHERE region_slug IS NULL OR region_slug = '' OR city_slug IS NULL OR city_slug = '' OR region IN ('chiloe', 'los_lagos', 'rm')`
    )
    .all();
  if (rowsNeedingGeo.length > 0) {
    const updateGeoStmt = db.prepare(
      'UPDATE listings SET region = ?, region_slug = ?, city_slug = ? WHERE id = ?'
    );
    const backfillTx = db.transaction((rows) => {
      for (const row of rows) {
        const resolved = resolveChileLocation(row.region, row.comuna);
        updateGeoStmt.run(resolved.regionName, resolved.regionSlug, resolved.citySlug, row.id);
      }
    });
    backfillTx(rowsNeedingGeo);
  }
}

const userColumns = new Set(
  db
    .prepare('PRAGMA table_info(users)')
    .all()
    .map((c) => c.name)
);
if (!userColumns.has('email_verified')) {
  db.exec('ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 1');
}

const siteMediaColumns = new Set(
  db
    .prepare('PRAGMA table_info(site_media_slots)')
    .all()
    .map((c) => c.name)
);
if (!siteMediaColumns.has('imageUrl')) {
  db.exec('ALTER TABLE site_media_slots ADD COLUMN imageUrl TEXT');
}
if (!siteMediaColumns.has('title')) {
  db.exec('ALTER TABLE site_media_slots ADD COLUMN title TEXT');
}
if (!siteMediaColumns.has('subtitle')) {
  db.exec('ALTER TABLE site_media_slots ADD COLUMN subtitle TEXT');
}
if (!siteMediaColumns.has('linkUrl')) {
  db.exec('ALTER TABLE site_media_slots ADD COLUMN linkUrl TEXT');
}

export function parseJsonSafe(str, fallback) {
  if (!str || typeof str !== 'string') return fallback;
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

export function isEnvAdminConfigured() {
  return Boolean(
    process.env.ADMIN_EMAIL &&
      process.env.ADMIN_EMAIL.trim().includes('@') &&
      process.env.ADMIN_PASSWORD &&
      process.env.ADMIN_PASSWORD.trim().length >= 6
  );
}

/**
 * If ADMIN_EMAIL and ADMIN_PASSWORD are provided in .env, ensure the owner admin
 * exists and always reflects the configured server-side credentials.
 */
export function syncEnvOwnerAdmin() {
  if (!isEnvAdminConfigured()) return;

  const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD.trim();
  const now = Date.now();
  const existing = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  const hash = bcrypt.hashSync(password, 10);

  if (existing) {
    db.prepare(
      'UPDATE users SET passwordHash = ?, role = ?, isOwner = 1, updatedAt = ? WHERE uid = ?'
    ).run(hash, 'admin', now, existing.uid);
    db.prepare(
      'INSERT OR REPLACE INTO admins (uid, email, grantedBy, createdAt) VALUES (?, ?, ?, ?)'
    ).run(existing.uid, email, 'env', now);
  } else {
    const uid = generateSafeId('owner');
    db.prepare(
      `INSERT INTO users (uid, email, passwordHash, displayName, role, isOwner, favoritesJson, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, 'admin', 1, '[]', ?, ?)`
    ).run(uid, email, hash, 'Administrador RelaxChiloé', now, now);
    db.prepare(
      'INSERT OR REPLACE INTO admins (uid, email, grantedBy, createdAt) VALUES (?, ?, ?, ?)'
    ).run(uid, email, 'env', now);
  }
}

export function hasAnyOwnerAdmin() {
  const row = db.prepare('SELECT uid FROM users WHERE isOwner = 1 LIMIT 1').get();
  return Boolean(row);
}

export function writeSecurityLogEntry(actorUid, actorEmail, event, status, details) {
  const id = generateSafeId('log');
  const now = Date.now();
  db.prepare(
    `INSERT INTO security_logs (id, actorUid, actorEmail, event, status, details, timestamp, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    clampString(actorUid || 'system', 128),
    clampString(actorEmail || 'sistema@relaxchiloe.local', 254),
    clampString(event, 120),
    ['success', 'warning', 'danger', 'info'].includes(status) ? status : 'info',
    clampString(details, 500),
    formatChileDateTime(new Date(now)),
    now
  );
}

export function mapUserPublic(row) {
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const isOwner = Boolean(row.isOwner) || (Boolean(envEmail) && row.email.toLowerCase() === envEmail);
  const adminRow = db.prepare('SELECT uid FROM admins WHERE uid = ?').get(row.uid);
  const isAdmin = isOwner || row.role === 'admin' || Boolean(adminRow);
  return {
    uid: row.uid,
    email: row.email,
    displayName: row.displayName,
    emailVerified: true,
    role: isAdmin ? 'admin' : 'user',
    isAdmin,
    isOwner,
    favorites: parseJsonSafe(row.favoritesJson, []),
  };
}

export function mapListingRow(row) {
  const listing = {
    id: row.id,
    ownerId: row.ownerId,
    name: row.name,
    age: Number(row.age) || 21,
    birthDate: row.birthDate || undefined,
    category: row.category,
    tier: row.tier || undefined,
    tags: row.tagsJson ? parseJsonSafe(row.tagsJson, undefined) : undefined,
    providerType: row.providerType === 'agencia' ? 'agencia' : 'independiente',
    agencyName: row.agencyName || undefined,
    region: row.region,
    regionSlug: row.region_slug || resolveChileLocation(row.region, row.comuna).regionSlug,
    comuna: row.comuna,
    citySlug: row.city_slug || resolveChileLocation(row.region, row.comuna).citySlug,
    isTouring: Boolean(row.is_touring),
    touringUntil: row.touring_until || undefined,
    title: row.title,
    description: row.description,
    photos: parseJsonSafe(row.photosJson, []),
    thumbPhotos: row.thumbPhotosJson ? parseJsonSafe(row.thumbPhotosJson, undefined) : undefined,
    videoUrl: row.videoUrl || undefined,
    videoStoragePath: row.videoStoragePath || undefined,
    phone: row.phone,
    whatsapp: row.whatsapp,
    hourlyRateCLP: Number(row.hourlyRateCLP) || 0,
    halfHourRateCLP: row.halfHourRateCLP !== null && row.halfHourRateCLP !== undefined ? Number(row.halfHourRateCLP) : undefined,
    rateUSD: row.rateUSD !== null && row.rateUSD !== undefined ? Number(row.rateUSD) : undefined,
    services: parseJsonSafe(row.servicesJson, []),
    whatTheyOfferDetails: row.whatTheyOfferDetailsJson
      ? parseJsonSafe(row.whatTheyOfferDetailsJson, undefined)
      : undefined,
    nationality: row.nationality,
    heightCm: row.heightCm !== null && row.heightCm !== undefined ? Number(row.heightCm) : undefined,
    hairColor: row.hairColor || undefined,
    includesPlace: Boolean(row.includesPlace),
    doesHomeDelivery: Boolean(row.doesHomeDelivery),
    isVerified: Boolean(row.isVerified),
    verifiedAt: row.verifiedAt ? Number(row.verifiedAt) : undefined,
    isVIP: Boolean(row.isVIP),
    isTop: Boolean(row.isTop),
    isElite: Boolean(row.isElite),
    planId: row.planId || undefined,
    viewsCount: Number(row.viewsCount) || 0,
    whatsappClicks: Number(row.whatsappClicks) || 0,
    rating: Number(row.rating) || 5.0,
    reviewsCount: Number(row.reviewsCount) || 0,
    schedule: row.schedule,
    publishedAt: row.publishedAt,
    bumpedAt: row.bumpedAt ? Number(row.bumpedAt) : undefined,
    availableTodayUntil: row.availableTodayUntil ? Number(row.availableTodayUntil) : undefined,
    expiresAt: row.expiresAt ? Number(row.expiresAt) : undefined,
    pendingChanges: row.pendingChangesJson ? parseJsonSafe(row.pendingChangesJson, undefined) : undefined,
    renewalRequest: row.renewalRequestJson ? parseJsonSafe(row.renewalRequestJson, undefined) : undefined,
    status: row.status,
    rejectionReason: row.rejectionReason || undefined,
    createdByAdmin: Boolean(row.created_by_admin),
    kycBypassAdmin: Boolean(row.kyc_bypass_admin),
  };
  return listing;
}

export function mapAdminStoryRow(row) {
  return {
    id: row.id,
    listingId: row.listingId || undefined,
    label: row.label,
    caption: row.caption,
    imageUrl: row.imageUrl || undefined,
    videoUrl: row.videoUrl || undefined,
    linkUrl: row.linkUrl || undefined,
    createdBy: row.createdBy,
    createdAt: Number(row.createdAt) || Date.now(),
  };
}

export function mapKycRow(row) {
  return {
    listingId: row.listingId,
    ownerId: row.ownerId,
    ownerEmail: row.ownerEmail,
    advertiserName: row.advertiserName,
    legalFullName: row.legalFullName || undefined,
    birthDate: row.birthDate || undefined,
    advertiserRUT: row.advertiserRUT,
    idDocumentData: row.idDocumentData || undefined,
    idDocumentBackData: row.idDocumentBackData || undefined,
    selfieLivenessData: row.selfieLivenessData || undefined,
    paymentProofData: row.paymentProofData || undefined,
    paymentRefNumber: row.paymentRefNumber || undefined,
    paymentAmountCLP: row.paymentAmountCLP !== null && row.paymentAmountCLP !== undefined ? Number(row.paymentAmountCLP) : undefined,
    planId: row.planId || 'basic',
    acceptedLegalAdult: Boolean(row.acceptedLegalAdult),
    acceptedConsentContent: Boolean(row.acceptedConsentContent),
    acceptedNeutralPlatform: Boolean(row.acceptedNeutralPlatform),
    termsVersion: row.termsVersion || undefined,
    kycStatus: row.kycStatus,
    reviewNotes: row.reviewNotes || undefined,
  };
}

export function mapReviewRow(row) {
  return {
    id: row.id,
    listingId: row.listingId,
    authorId: row.authorId,
    author: row.author,
    rating: Number(row.rating) || 5,
    date: row.date,
    comment: row.comment,
    verifiedEncounter: Boolean(row.verifiedEncounter),
    replyFromAdvertiser: row.replyFromAdvertiser || undefined,
    status: row.status,
  };
}

export function mapReportRow(row) {
  return {
    id: row.id,
    listingId: row.listingId,
    listingName: row.listingName,
    reporterId: row.reporterId,
    targetType: row.targetType || 'listing',
    reason: row.reason,
    details: row.details,
    status: row.status,
    adminNote: row.adminNote || undefined,
    createdAtLabel: formatChileDateTime(new Date(row.createdAt || Date.now())),
  };
}

export function mapMotelRow(row) {
  return {
    id: row.id,
    name: row.name,
    comuna: row.comuna,
    region: row.region,
    address: row.address,
    price3HoursCLP: Number(row.price3HoursCLP) || 0,
    priceOvernightCLP: Number(row.priceOvernightCLP) || 0,
    rating: Number(row.rating) || 4.9,
    phone: row.phone,
    whatsapp: row.whatsapp || undefined,
    website: row.website || undefined,
    features: parseJsonSafe(row.featuresJson, []),
    photo: row.photo,
    discretionLevel: row.discretionLevel,
    active: Boolean(row.active),
    authorizationConfirmed: Boolean(row.authorizationConfirmed),
    authorizedBy: row.authorizedBy,
  };
}

export function mapTopicRow(row) {
  return {
    id: row.id,
    authorId: row.authorId,
    author: row.author,
    title: row.title,
    category: row.category,
    comuna: row.comuna,
    content: row.content,
    repliesCount: Number(row.repliesCount) || 0,
    viewsCount: Number(row.viewsCount) || 1,
    lastActivity: row.lastActivity,
    isPinned: Boolean(row.isPinned),
    status: row.status,
  };
}

export function mapReplyRow(row) {
  return {
    id: row.id,
    topicId: row.topicId,
    authorId: row.authorId,
    author: row.author,
    content: row.content,
    date: row.date,
    isModerator: Boolean(row.isModerator),
    status: row.status,
  };
}

export function mapStoryRow(row) {
  return {
    id: row.id,
    authorId: row.authorId,
    author: row.author,
    title: row.title,
    comuna: row.comuna,
    date: row.date,
    readsCount: Number(row.readsCount) || 1,
    likesCount: Number(row.likesCount) || 0,
    excerpt: row.excerpt,
    content: row.content,
    tags: parseJsonSafe(row.tagsJson, []),
    status: row.status,
  };
}

export function mapSecurityLogRow(row) {
  return {
    id: row.id,
    actorUid: row.actorUid,
    actorEmail: row.actorEmail,
    event: row.event,
    status: row.status,
    details: row.details,
    timestamp: row.timestamp,
  };
}

export function mapAdminRow(row) {
  return {
    uid: row.uid,
    email: row.email,
    grantedBy: row.grantedBy,
    createdAtLabel: formatChileDateTime(new Date(row.createdAt || Date.now())),
  };
}

export function runExpirationSweep() {
  const now = Date.now();
  const expiredRes = db
    .prepare(
      `UPDATE listings
       SET status = 'expired', isVIP = 0, isTop = 0, availableTodayUntil = 0, updatedAt = ?
       WHERE status = 'active' AND expiresAt IS NOT NULL AND expiresAt > 0 AND expiresAt <= ?`
    )
    .run(now, now);

  const availRes = db
    .prepare(
      `UPDATE listings
       SET availableTodayUntil = 0, updatedAt = ?
       WHERE status = 'active' AND availableTodayUntil IS NOT NULL AND availableTodayUntil > 0 AND availableTodayUntil <= ?`
    )
    .run(now, now);

  return {
    expiredCount: expiredRes.changes || 0,
    clearedAvailabilityCount: availRes.changes || 0,
  };
}
