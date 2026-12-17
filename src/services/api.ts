import {
  AdminDirectStory,
  AdminRecord,
  AdReport,
  CategoryType,
  ForumReply,
  ForumTopic,
  KycVerification,
  Listing,
  MotelGuide,
  Review,
  SecurityAuditLog,
  Story,
} from '../types';
import { clampString, generateSafeDocId, sanitizeId } from '../utils/imageCompression';

export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  role: 'user' | 'admin';
  isAdmin: boolean;
  isOwner: boolean;
  favorites: string[];
}

// Session JWT held strictly in JS memory (never persisted in localStorage/sessionStorage)
let sessionJwtToken: string | null = null;

export function setAuthToken(token: string | null) {
  sessionJwtToken = token;
}

export function getAuthToken(): string | null {
  return sessionJwtToken;
}

// Lightweight local refresh bus so mutations trigger instant UI sync across components
type RefreshChannel =
  | 'listings'
  | 'myListings'
  | 'adminListings'
  | 'adminKyc'
  | 'adminReports'
  | 'adminLogs'
  | 'motels'
  | 'adminMotels'
  | 'forumTopics'
  | 'adminForumTopics'
  | 'stories'
  | 'adminStories'
  | 'admins'
  | 'reviews'
  | 'forumReplies'
  | 'siteMedia';

const channelListeners = new Map<RefreshChannel, Set<() => void>>();

function notifyChannels(...channels: RefreshChannel[]) {
  channels.forEach((ch) => {
    const set = channelListeners.get(ch);
    if (set) {
      set.forEach((fn) => fn());
    }
  });
}

function createLiveSubscription<T>(
  channel: RefreshChannel,
  fetcher: () => Promise<T>,
  onData: (data: T) => void,
  pollIntervalMs = 20000
): () => void {
  let active = true;
  let inFlight = false;

  const run = async () => {
    if (!active || inFlight) return;
    inFlight = true;
    try {
      const data = await fetcher();
      if (active) onData(data);
    } catch {
      // Silently ignore transient network hiccups during background refresh
    } finally {
      inFlight = false;
    }
  };

  let set = channelListeners.get(channel);
  if (!set) {
    set = new Set();
    channelListeners.set(channel, set);
  }
  set.add(run);

  run();
  const timer = window.setInterval(() => {
    if (document.visibilityState === 'visible') {
      run();
    }
  }, pollIntervalMs);

  return () => {
    active = false;
    window.clearInterval(timer);
    channelListeners.get(channel)?.delete(run);
  };
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (sessionJwtToken) {
    headers.set('Authorization', `Bearer ${sessionJwtToken}`);
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json().catch(() => ({})) : {};

  if (!res.ok) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        `Error del servidor (${res.status}).`
    );
  }

  return data as T;
}

// ============================================================================
// AUTH API
// ============================================================================

export async function apiGetAdminBootstrapStatus(): Promise<{
  needsBootstrap: boolean;
  envConfigured: boolean;
}> {
  return apiRequest('/api/auth/admin-bootstrap-status');
}

export async function apiBootstrapAdmin(input: {
  email: string;
  password: string;
  displayName?: string;
}): Promise<{ token: string; user: AppUser }> {
  return apiRequest('/api/auth/admin-bootstrap', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function apiRegister(input: {
  email: string;
  password: string;
  displayName: string;
}): Promise<{ token: string; user: AppUser }> {
  return apiRequest('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function apiLogin(input: {
  email: string;
  password: string;
}): Promise<{ token: string; user: AppUser }> {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function apiGetMe(): Promise<{ user: AppUser }> {
  return apiRequest('/api/auth/me');
}

export async function apiUpdateFavorites(favorites: string[]): Promise<{ favorites: string[] }> {
  return apiRequest('/api/auth/favorites', {
    method: 'PUT',
    body: JSON.stringify({ favorites }),
  });
}

// ============================================================================
// UPLOADS & PROTECTED KYC STREAMING
// ============================================================================

export async function uploadPublicFile(
  blob: Blob,
  options: { scope: 'listing' | 'motel' | 'site_media'; targetId: string; kind?: string }
): Promise<string> {
  const formData = new FormData();
  const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/jpeg' ? 'jpg' : 'webp';
  formData.append('file', blob, `${options.kind || 'img'}.${ext}`);
  formData.append('scope', options.scope);
  formData.append('targetId', sanitizeId(options.targetId));
  if (options.kind) formData.append('kind', sanitizeId(options.kind));

  const res = await apiRequest<{ url: string }>('/api/uploads/public', {
    method: 'POST',
    body: formData,
  });
  return res.url;
}

export async function uploadPublicVideoFile(
  file: File,
  options: { targetId: string; scope?: 'listing' | 'site_media' }
): Promise<{ url: string; storagePath: string }> {
  const formData = new FormData();
  formData.append('file', file, file.name || 'clip.mp4');
  formData.append('targetId', sanitizeId(options.targetId));
  if (options.scope) formData.append('scope', options.scope);

  const res = await apiRequest<{ url: string; storagePath: string }>('/api/uploads/video', {
    method: 'POST',
    body: formData,
  });
  return { url: res.url, storagePath: res.storagePath };
}

export type SiteMediaSlotKey =
  | 'slide_1_vip'
  | 'slide_2_motels'
  | 'slide_3_masajes'
  | 'slide_4_video'
  | 'story_founders'
  | 'story_chiloe_vip'
  | 'story_motels'
  | 'story_elite'
  | 'story_masajes'
  | 'story_video';

export interface SiteMediaSlotEntry {
  videoUrl: string;
  imageUrl?: string;
  title?: string;
  subtitle?: string;
  linkUrl?: string;
  updatedAt: number;
}

export type SiteMediaMap = Partial<Record<SiteMediaSlotKey, SiteMediaSlotEntry>>;

export async function getSiteMediaBundle(): Promise<{
  slots: SiteMediaMap;
  directStories: AdminDirectStory[];
}> {
  const res = await apiRequest<{ slots: SiteMediaMap; directStories?: AdminDirectStory[] }>(
    '/api/site-media'
  );
  return {
    slots: res.slots || {},
    directStories: res.directStories || [],
  };
}

export async function getSiteMedia(): Promise<SiteMediaMap> {
  const bundle = await getSiteMediaBundle();
  return bundle.slots;
}

export function subscribeSiteMedia(onData: (slots: SiteMediaMap) => void): () => void {
  return createLiveSubscription('siteMedia', getSiteMedia, onData, 30000);
}

export function subscribeDirectStories(onData: (stories: AdminDirectStory[]) => void): () => void {
  return createLiveSubscription(
    'siteMedia',
    async () => {
      const bundle = await getSiteMediaBundle();
      return bundle.directStories;
    },
    onData,
    25000
  );
}

export async function uploadAdminSiteMediaVideo(
  slotKey: SiteMediaSlotKey,
  file: File
): Promise<{ slotKey: SiteMediaSlotKey; videoUrl: string; updatedAt: number }> {
  const formData = new FormData();
  formData.append('file', file, file.name || `${slotKey}.mp4`);
  const res = await apiRequest<{ slotKey: SiteMediaSlotKey; videoUrl: string; updatedAt: number }>(
    `/api/admin/site-media/${sanitizeId(slotKey)}`,
    {
      method: 'POST',
      body: formData,
    }
  );
  notifyChannels('siteMedia', 'adminLogs');
  return res;
}

export async function deleteAdminSiteMediaVideo(slotKey: SiteMediaSlotKey): Promise<void> {
  await apiRequest(`/api/admin/site-media/${sanitizeId(slotKey)}`, {
    method: 'DELETE',
  });
  notifyChannels('siteMedia', 'adminLogs');
}

export async function updateListingVideo(
  listingId: string,
  payload: { videoUrl: string | null; videoStoragePath: string | null }
): Promise<{ ok: boolean; videoUrl: string | null; videoStoragePath: string | null }> {
  const res = await apiRequest<{
    ok: boolean;
    videoUrl: string | null;
    videoStoragePath: string | null;
  }>(`/api/listings/${sanitizeId(listingId)}/video`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  notifyChannels('listings', 'myListings', 'adminListings');
  return res;
}

export async function uploadKycFile(
  blob: Blob,
  options: { listingId: string; kind: string }
): Promise<string> {
  const formData = new FormData();
  const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/jpeg' ? 'jpg' : 'webp';
  formData.append('file', blob, `${options.kind}.${ext}`);
  formData.append('listingId', sanitizeId(options.listingId));
  formData.append('kind', sanitizeId(options.kind));

  const res = await apiRequest<{ url: string }>('/api/uploads/kyc', {
    method: 'POST',
    body: formData,
  });
  return res.url;
}

/**
 * Fetches a protected private KYC document with the Bearer JWT header and returns a Blob object URL.
 * Remember to revoke the returned URL with URL.revokeObjectURL when closing the preview modal.
 */
export async function fetchProtectedKycBlobUrl(url: string): Promise<{
  objectUrl: string;
  shouldRevoke: boolean;
}> {
  if (!url.startsWith('/api/admin/kyc-file/')) {
    return { objectUrl: url, shouldRevoke: false };
  }
  const headers = new Headers();
  if (sessionJwtToken) {
    headers.set('Authorization', `Bearer ${sessionJwtToken}`);
  }
  const res = await fetch(url, { headers });
  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    throw new Error(errJson.error || 'El documento ya no está disponible en el servidor.');
  }
  const blob = await res.blob();
  return { objectUrl: URL.createObjectURL(blob), shouldRevoke: true };
}

// ============================================================================
// LISTINGS SUBSCRIPTIONS & MUTATIONS
// ============================================================================

export function subscribeActiveListings(onData: (listings: Listing[]) => void): () => void {
  return createLiveSubscription(
    'listings',
    async () => {
      const data = await apiRequest<{ listings: Listing[] }>('/api/listings');
      return data.listings || [];
    },
    onData
  );
}

export function subscribeMyListings(
  ownerUid: string,
  onData: (listings: Listing[]) => void
): () => void {
  if (!ownerUid) return () => {};
  return createLiveSubscription(
    'myListings',
    async () => {
      const data = await apiRequest<{ listings: Listing[] }>('/api/listings/mine');
      return data.listings || [];
    },
    onData
  );
}

export function subscribeAllListingsAdmin(onData: (listings: Listing[]) => void): () => void {
  return createLiveSubscription(
    'adminListings',
    async () => {
      const data = await apiRequest<{ listings: Listing[] }>('/api/admin/listings');
      return data.listings || [];
    },
    onData
  );
}

export interface PublishAdInput {
  listingId?: string;
  name: string;
  legalFullName: string;
  birthDate: string;
  age: number;
  category: CategoryType;
  tags?: string[];
  providerType: 'independiente' | 'agencia';
  region: string;
  comuna: string;
  isTouring?: boolean;
  touringUntil?: string | null;
  title: string;
  description: string;
  photos: string[];
  thumbPhotos?: string[];
  videoUrl?: string;
  videoStoragePath?: string;
  phone: string;
  whatsapp: string;
  hourlyRateCLP: number;
  halfHourRateCLP: number;
  services: string[];
  nationality: string;
  includesPlace: boolean;
  doesHomeDelivery: boolean;
  schedule: string;
  planId: 'basic' | 'destacado' | 'vip_top';
  advertiserRUT: string;
  idDocumentData: string;
  idDocumentBackData?: string;
  selfieLivenessData?: string;
  paymentProofData?: string;
  paymentRefNumber?: string;
  paymentAmountCLP?: number;
}

export async function createListingWithKyc(input: PublishAdInput): Promise<string> {
  const listingId = input.listingId ? sanitizeId(input.listingId) : generateSafeDocId('ad');
  const res = await apiRequest<{ listingId: string }>('/api/listings', {
    method: 'POST',
    body: JSON.stringify({ ...input, listingId }),
  });
  notifyChannels('myListings', 'adminListings', 'adminKyc');
  return res.listingId;
}

export async function updateOwnerListingSafeAndPending(
  listing: Listing,
  updates: {
    title: string;
    description: string;
    photos?: string[];
    region?: string;
    comuna?: string;
    isTouring?: boolean;
    touringUntil?: string | null;
    hourlyRateCLP: number;
    halfHourRateCLP: number;
    schedule: string;
    phone: string;
    whatsapp: string;
    includesPlace: boolean;
    doesHomeDelivery: boolean;
  }
): Promise<{ queuedForModeration: boolean }> {
  const res = await apiRequest<{ queuedForModeration: boolean }>(
    `/api/listings/${sanitizeId(listing.id)}/owner`,
    {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }
  );
  notifyChannels('listings', 'myListings', 'adminListings');
  return { queuedForModeration: Boolean(res.queuedForModeration) };
}

export async function toggleOwnerAvailableToday(
  listingId: string,
  enable: boolean,
  durationHours = 6
): Promise<number> {
  const res = await apiRequest<{ availableTodayUntil: number }>(
    `/api/listings/${sanitizeId(listingId)}/available-today`,
    {
      method: 'PATCH',
      body: JSON.stringify({ enable, durationHours }),
    }
  );
  notifyChannels('listings', 'myListings', 'adminListings');
  return res.availableTodayUntil;
}

export async function toggleOwnerListingPause(
  listingId: string,
  _currentStatus: 'active' | 'paused'
): Promise<void> {
  await apiRequest(`/api/listings/${sanitizeId(listingId)}/pause`, {
    method: 'PATCH',
  });
  notifyChannels('listings', 'myListings', 'adminListings');
}

export async function deleteListingById(
  listingId: string,
  _alsoDeleteKyc = true,
  _ownerId?: string
): Promise<void> {
  await apiRequest(`/api/listings/${sanitizeId(listingId)}`, {
    method: 'DELETE',
  });
  notifyChannels('listings', 'myListings', 'adminListings', 'adminKyc', 'adminLogs');
}

export async function resubmitRejectedKyc(
  listingId: string,
  docs: {
    idDocumentData?: string;
    idDocumentBackData?: string;
    selfieLivenessData?: string;
  }
): Promise<void> {
  await apiRequest(`/api/listings/${sanitizeId(listingId)}/resubmit-kyc`, {
    method: 'POST',
    body: JSON.stringify(docs),
  });
  notifyChannels('myListings', 'adminListings', 'adminKyc');
}

export async function submitPlanRenewalRequest(
  listingId: string,
  renewal: {
    planId: 'destacado' | 'vip_top';
    paymentRefNumber: string;
    paymentProofData?: string;
  }
): Promise<void> {
  await apiRequest(`/api/listings/${sanitizeId(listingId)}/renewal`, {
    method: 'POST',
    body: JSON.stringify(renewal),
  });
  notifyChannels('myListings', 'adminListings');
}

export async function recordListingView(listingId: string): Promise<void> {
  try {
    await apiRequest(`/api/listings/${sanitizeId(listingId)}/view`, { method: 'POST' });
  } catch {
    // Non-blocking metric
  }
}

export async function recordListingWhatsAppClick(listingId: string): Promise<void> {
  try {
    await apiRequest(`/api/listings/${sanitizeId(listingId)}/whatsapp`, { method: 'POST' });
  } catch {
    // Non-blocking metric
  }
}

// ============================================================================
// ADMIN MODERATION, E-KYC, CRON & AUDIT LOGS
// ============================================================================

export async function writeSecurityLog(
  event: string,
  status: 'success' | 'warning' | 'danger' | 'info',
  details: string
): Promise<void> {
  try {
    await apiRequest('/api/admin/logs', {
      method: 'POST',
      body: JSON.stringify({ event, status, details }),
    });
    notifyChannels('adminLogs');
  } catch {
    // Non-blocking audit call
  }
}

export function subscribeSecurityLogs(onData: (logs: SecurityAuditLog[]) => void): () => void {
  return createLiveSubscription(
    'adminLogs',
    async () => {
      const data = await apiRequest<{ logs: SecurityAuditLog[] }>('/api/admin/logs');
      return data.logs || [];
    },
    onData
  );
}

export function subscribeAdminKycList(onData: (records: KycVerification[]) => void): () => void {
  return createLiveSubscription(
    'adminKyc',
    async () => {
      const data = await apiRequest<{ records: KycVerification[] }>('/api/admin/kyc');
      return data.records || [];
    },
    onData
  );
}

export async function adminApproveListing(
  listing: Listing,
  options: { grantVIP: boolean; grantTop: boolean; durationDays?: number; notes?: string }
): Promise<void> {
  await apiRequest(`/api/admin/kyc/${sanitizeId(listing.id)}/approve`, {
    method: 'POST',
    body: JSON.stringify(options),
  });
  notifyChannels('listings', 'myListings', 'adminListings', 'adminKyc', 'adminLogs');
}

export async function adminApproveRenewal(listing: Listing): Promise<void> {
  await apiRequest(`/api/admin/listings/${sanitizeId(listing.id)}/renewal/approve`, {
    method: 'POST',
  });
  notifyChannels('listings', 'myListings', 'adminListings', 'adminLogs');
}

export async function adminRejectRenewal(listing: Listing): Promise<void> {
  await apiRequest(`/api/admin/listings/${sanitizeId(listing.id)}/renewal/reject`, {
    method: 'POST',
  });
  notifyChannels('myListings', 'adminListings', 'adminLogs');
}

export async function adminApprovePendingChanges(listing: Listing): Promise<void> {
  await apiRequest(`/api/admin/listings/${sanitizeId(listing.id)}/pending-changes/approve`, {
    method: 'POST',
  });
  notifyChannels('listings', 'myListings', 'adminListings', 'adminLogs');
}

export async function adminRejectPendingChanges(listing: Listing): Promise<void> {
  await apiRequest(`/api/admin/listings/${sanitizeId(listing.id)}/pending-changes/reject`, {
    method: 'POST',
  });
  notifyChannels('myListings', 'adminListings', 'adminLogs');
}

export async function adminRejectListing(listing: Listing, reason: string): Promise<void> {
  await apiRequest(`/api/admin/listings/${sanitizeId(listing.id)}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
  notifyChannels('listings', 'myListings', 'adminListings', 'adminKyc', 'adminLogs');
}

export async function adminToggleVIP(listing: Listing): Promise<void> {
  await apiRequest(`/api/admin/listings/${sanitizeId(listing.id)}/toggle-vip`, {
    method: 'POST',
  });
  notifyChannels('listings', 'myListings', 'adminListings', 'adminLogs');
}

export async function adminToggleVerified(listing: Listing): Promise<void> {
  await apiRequest(`/api/admin/listings/${sanitizeId(listing.id)}/toggle-verified`, {
    method: 'POST',
  });
  notifyChannels('listings', 'myListings', 'adminListings', 'adminLogs');
}

export async function adminRunAutosubeVIP(_listings: Listing[]): Promise<number> {
  const res = await apiRequest<{ updatedCount: number }>('/api/admin/listings/autosube-vip', {
    method: 'POST',
  });
  notifyChannels('listings', 'adminListings', 'adminLogs');
  return res.updatedCount || 0;
}

export async function adminRunExpirationSweep(): Promise<{
  expiredCount: number;
  clearedAvailabilityCount: number;
}> {
  const res = await apiRequest<{ expiredCount: number; clearedAvailabilityCount: number }>(
    '/api/admin/cron/expire',
    { method: 'POST' }
  );
  notifyChannels('listings', 'adminListings', 'adminLogs');
  return res;
}

// ============================================================================
// SECONDARY MODERATORS RBAC
// ============================================================================

export function subscribeAdminsList(onData: (admins: AdminRecord[]) => void): () => void {
  return createLiveSubscription(
    'admins',
    async () => {
      const data = await apiRequest<{ admins: AdminRecord[] }>('/api/admin/moderators');
      return data.admins || [];
    },
    onData
  );
}

export async function adminGrantModerator(uid: string, email: string): Promise<void> {
  await apiRequest('/api/admin/moderators', {
    method: 'POST',
    body: JSON.stringify({ uid: uid.trim(), email: email.trim().toLowerCase() }),
  });
  notifyChannels('admins', 'adminLogs');
}

export async function adminRevokeModerator(uid: string, _email: string): Promise<void> {
  await apiRequest(`/api/admin/moderators/${sanitizeId(uid)}`, {
    method: 'DELETE',
  });
  notifyChannels('admins', 'adminLogs');
}

// ============================================================================
// REVIEWS
// ============================================================================

export function subscribeListingReviews(
  listingId: string,
  onData: (reviews: Review[]) => void
): () => void {
  const safeId = sanitizeId(listingId);
  return createLiveSubscription(
    'reviews',
    async () => {
      const data = await apiRequest<{ reviews: Review[] }>(`/api/listings/${safeId}/reviews`);
      return data.reviews || [];
    },
    onData
  );
}

export async function addListingReview(
  listingId: string,
  author: string,
  rating: number,
  comment: string
): Promise<void> {
  await apiRequest(`/api/listings/${sanitizeId(listingId)}/reviews`, {
    method: 'POST',
    body: JSON.stringify({ author, rating, comment }),
  });
  notifyChannels('reviews', 'listings');
}

export async function replyToListingReview(
  listingId: string,
  reviewId: string,
  replyText: string
): Promise<void> {
  await apiRequest(
    `/api/listings/${sanitizeId(listingId)}/reviews/${sanitizeId(reviewId)}/reply`,
    {
      method: 'PATCH',
      body: JSON.stringify({ replyText }),
    }
  );
  notifyChannels('reviews');
}

// ============================================================================
// REPORTS (SUPPORTS UNAUTHENTICATED ANONYMOUS URGENT SUBMISSIONS)
// ============================================================================

export async function submitAdReport(
  listingId: string,
  listingName: string,
  reason: AdReport['reason'],
  details: string,
  targetType: AdReport['targetType'] = 'listing'
): Promise<void> {
  await apiRequest('/api/reports', {
    method: 'POST',
    body: JSON.stringify({
      listingId: listingId && listingId.trim() ? sanitizeId(listingId.trim()) : 'general',
      listingName: clampString(listingName || 'Portal RelaxChiloé', 120),
      reason,
      details: clampString(details, 1000),
      targetType,
    }),
  });
  notifyChannels('adminReports');
}

export function subscribeAdminReports(onData: (reports: AdReport[]) => void): () => void {
  return createLiveSubscription(
    'adminReports',
    async () => {
      const data = await apiRequest<{ reports: AdReport[] }>('/api/admin/reports');
      return data.reports || [];
    },
    onData
  );
}

export async function adminResolveReport(
  report: AdReport,
  nextStatus: 'resolved' | 'dismissed',
  adminNote: string,
  suspendTarget = false
): Promise<void> {
  await apiRequest(`/api/admin/reports/${sanitizeId(report.id)}/resolve`, {
    method: 'POST',
    body: JSON.stringify({ nextStatus, adminNote, suspendTarget }),
  });
  notifyChannels('adminReports', 'listings', 'adminListings', 'forumTopics', 'adminForumTopics', 'adminLogs');
}

// ============================================================================
// AUTHORIZED MOTELS
// ============================================================================

export function subscribePublicMotels(onData: (motels: MotelGuide[]) => void): () => void {
  return createLiveSubscription(
    'motels',
    async () => {
      const data = await apiRequest<{ motels: MotelGuide[] }>('/api/motels');
      return data.motels || [];
    },
    onData
  );
}

export function subscribeAdminMotels(onData: (motels: MotelGuide[]) => void): () => void {
  return createLiveSubscription(
    'adminMotels',
    async () => {
      const data = await apiRequest<{ motels: MotelGuide[] }>('/api/admin/motels');
      return data.motels || [];
    },
    onData
  );
}

export async function adminCreateMotel(input: {
  name: string;
  comuna: string;
  region: string;
  address: string;
  price3HoursCLP: number;
  priceOvernightCLP: number;
  phone: string;
  whatsapp?: string;
  website?: string;
  features: string[];
  photo: string;
  discretionLevel: 'Máxima' | 'Alta' | 'Privada';
  authorizationConfirmed: boolean;
  authorizedBy: string;
}): Promise<string> {
  const res = await apiRequest<{ id: string }>('/api/admin/motels', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  notifyChannels('motels', 'adminMotels', 'adminLogs');
  return res.id;
}

export async function adminToggleMotelActive(motel: MotelGuide): Promise<void> {
  await apiRequest(`/api/admin/motels/${sanitizeId(motel.id)}/toggle`, {
    method: 'PATCH',
  });
  notifyChannels('motels', 'adminMotels', 'adminLogs');
}

export async function adminDeleteMotel(motel: MotelGuide): Promise<void> {
  await apiRequest(`/api/admin/motels/${sanitizeId(motel.id)}`, {
    method: 'DELETE',
  });
  notifyChannels('motels', 'adminMotels', 'adminLogs');
}

// ============================================================================
// FORUM TOPICS & REPLIES
// ============================================================================

export function subscribeForumTopics(onData: (topics: ForumTopic[]) => void): () => void {
  return createLiveSubscription(
    'forumTopics',
    async () => {
      const data = await apiRequest<{ topics: ForumTopic[] }>('/api/forum/topics');
      return data.topics || [];
    },
    onData
  );
}

export function subscribeAdminForumTopics(onData: (topics: ForumTopic[]) => void): () => void {
  return createLiveSubscription(
    'adminForumTopics',
    async () => {
      const data = await apiRequest<{ topics: ForumTopic[] }>('/api/admin/forum/topics');
      return data.topics || [];
    },
    onData
  );
}

export async function adminToggleForumTopicStatus(topic: ForumTopic): Promise<void> {
  await apiRequest(`/api/admin/forum/topics/${sanitizeId(topic.id)}/toggle`, {
    method: 'PATCH',
  });
  notifyChannels('forumTopics', 'adminForumTopics', 'adminLogs');
}

export async function adminDeleteForumTopic(topic: ForumTopic): Promise<void> {
  await apiRequest(`/api/admin/forum/topics/${sanitizeId(topic.id)}`, {
    method: 'DELETE',
  });
  notifyChannels('forumTopics', 'adminForumTopics', 'adminLogs');
}

export async function createForumTopic(input: {
  title: string;
  category: ForumTopic['category'];
  author: string;
  comuna: string;
  content: string;
}): Promise<string> {
  const res = await apiRequest<{ id: string }>('/api/forum/topics', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  notifyChannels('forumTopics', 'adminForumTopics');
  return res.id;
}

export function subscribeForumReplies(
  topicId: string,
  onData: (replies: ForumReply[]) => void
): () => void {
  const safeId = sanitizeId(topicId);
  return createLiveSubscription(
    'forumReplies',
    async () => {
      const data = await apiRequest<{ replies: ForumReply[] }>(
        `/api/forum/topics/${safeId}/replies`
      );
      return data.replies || [];
    },
    onData
  );
}

export async function addForumReply(
  topicId: string,
  author: string,
  content: string,
  _isModerator = false
): Promise<void> {
  await apiRequest(`/api/forum/topics/${sanitizeId(topicId)}/replies`, {
    method: 'POST',
    body: JSON.stringify({ author, content }),
  });
  notifyChannels('forumReplies', 'forumTopics');
}

// ============================================================================
// STORIES
// ============================================================================

export function subscribeStories(onData: (stories: Story[]) => void): () => void {
  return createLiveSubscription(
    'stories',
    async () => {
      const data = await apiRequest<{ stories: Story[] }>('/api/stories');
      return data.stories || [];
    },
    onData
  );
}

export function subscribeAdminStories(onData: (stories: Story[]) => void): () => void {
  return createLiveSubscription(
    'adminStories',
    async () => {
      const data = await apiRequest<{ stories: Story[] }>('/api/admin/stories');
      return data.stories || [];
    },
    onData
  );
}

export async function adminToggleStoryStatus(story: Story): Promise<void> {
  await apiRequest(`/api/admin/stories/${sanitizeId(story.id)}/toggle`, {
    method: 'PATCH',
  });
  notifyChannels('stories', 'adminStories', 'adminLogs');
}

export async function adminDeleteStory(story: Story): Promise<void> {
  await apiRequest(`/api/admin/stories/${sanitizeId(story.id)}`, {
    method: 'DELETE',
  });
  notifyChannels('stories', 'adminStories', 'adminLogs');
}

export async function createStory(input: {
  title: string;
  author: string;
  comuna: string;
  content: string;
  tags: string[];
}): Promise<string> {
  const res = await apiRequest<{ id: string }>('/api/stories', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  notifyChannels('stories', 'adminStories');
  return res.id;
}

export async function likeStoryInFirestore(storyId: string): Promise<void> {
  try {
    await apiRequest(`/api/stories/${sanitizeId(storyId)}/like`, {
      method: 'POST',
    });
    notifyChannels('stories');
  } catch {
    // Silent fallback for non-persisted sample stories
  }
}

// ============================================================================
// ADMIN DIRECT PUBLISH MODULE API (ADMIN RBAC ONLY)
// ============================================================================

export interface AdminUserSummary {
  uid: string;
  email: string;
  displayName: string;
  role: string;
  isOwner: boolean;
  createdAt: number;
}

export interface AdminDirectProfilePayload {
  listingId?: string;
  accountMode: 'create' | 'existing' | 'admin';
  account?: {
    email: string;
    password: string;
    displayName: string;
  };
  ownerUid?: string;
  name: string;
  age: number;
  category: CategoryType;
  providerType: 'independiente' | 'agencia';
  nationality: string;
  region: string;
  comuna: string;
  isTouring?: boolean;
  touringUntil?: string | null;
  title: string;
  description: string;
  photos: string[];
  thumbPhotos?: string[];
  videoUrl?: string | null;
  videoStoragePath?: string | null;
  phone: string;
  whatsapp: string;
  schedule: string;
  hourlyRateCLP: number;
  halfHourRateCLP?: number | null;
  includesPlace: boolean;
  doesHomeDelivery: boolean;
  services: string[];
  tags: string[];
  isVerified: boolean;
  isVIP: boolean;
  isTop: boolean;
  isElite: boolean;
  availableToday: boolean;
  durationDays: number;
}

export interface CreatedAccountCredentials {
  uid: string;
  email: string;
  password: string;
  displayName: string;
}

export async function adminFetchUsers(): Promise<AdminUserSummary[]> {
  const res = await apiRequest<{ users: AdminUserSummary[] }>('/api/admin/users');
  return res.users || [];
}

export async function adminDirectCreateProfile(
  payload: AdminDirectProfilePayload
): Promise<{
  id: string;
  listing: Listing;
  createdCredentials: CreatedAccountCredentials | null;
}> {
  const res = await apiRequest<{
    id: string;
    listing: Listing;
    createdCredentials: CreatedAccountCredentials | null;
  }>('/api/admin/direct-profile', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  notifyChannels('listings', 'myListings', 'adminListings', 'adminLogs');
  return res;
}

export async function adminDirectEditProfile(
  listingId: string,
  patch: Partial<AdminDirectProfilePayload> & {
    status?: Listing['status'];
    extendDays?: number;
    bumpNow?: boolean;
  }
): Promise<{ ok: boolean; listing: Listing }> {
  const res = await apiRequest<{ ok: boolean; listing: Listing }>(
    `/api/admin/direct-profile/${sanitizeId(listingId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }
  );
  notifyChannels('listings', 'myListings', 'adminListings', 'adminLogs');
  return res;
}

export async function adminDirectPublishContent(
  payload:
    | {
        contentType: 'story_916';
        label: string;
        caption: string;
        listingId?: string;
        imageUrl?: string;
        videoUrl?: string;
        linkUrl?: string;
      }
    | {
        contentType: 'banner_slide';
        slotKey: 'slide_1_vip' | 'slide_2_motels' | 'slide_3_masajes' | 'slide_4_video';
        imageUrl?: string;
        videoUrl?: string;
        title?: string;
        subtitle?: string;
        linkUrl?: string;
      }
    | {
        contentType: 'forum_topic';
        title: string;
        category: ForumTopic['category'];
        comuna: string;
        content: string;
        isPinned?: boolean;
        author?: string;
      }
    | {
        contentType: 'relato';
        title: string;
        comuna: string;
        content: string;
        excerpt?: string;
        tags?: string[];
        author?: string;
      }
): Promise<{ ok: boolean }> {
  const res = await apiRequest<{ ok: boolean }>('/api/admin/direct-content', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  notifyChannels(
    'siteMedia',
    'forumTopics',
    'adminForumTopics',
    'stories',
    'adminStories',
    'adminLogs'
  );
  return res;
}

export async function adminDeleteDirectStory(storyId: string): Promise<void> {
  await apiRequest(`/api/admin/direct-stories/${sanitizeId(storyId)}`, {
    method: 'DELETE',
  });
  notifyChannels('siteMedia', 'adminLogs');
}
