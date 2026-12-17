export type CategoryType =
  | 'todos'
  | 'elite'
  | 'destacadas_vip'
  | 'destacadas_top'
  | 'masajistas'
  | 'destacadas'
  | 'maduras'
  | 'trans'
  | 'fantasias'
  | 'creadoras_contenido'
  | 'chiloe'
  | 'vina_del_mar'
  | 'videollamadas'
  | 'venta_packs'
  | 'fono_erotico'
  | 'internacional'
  // Legacy compatibility:
  | 'vip'
  | 'masajes'
  | 'acompanantes'
  | 'independientes'
  | 'agencias'
  | 'hombres'
  | 'virtual';

export type ListingTier = 'standard' | 'featured' | 'top' | 'vip' | 'elite';

export interface RelaxChileSection {
  id: CategoryType;
  title: string;
  subtitle: string;
  avatarUrl: string;
  isIcon?: boolean;
  iconBgColor?: string;
  badge?: string;
}

export interface Review {
  id: string;
  listingId?: string;
  authorId?: string;
  author: string;
  rating: number;
  date: string;
  comment: string;
  verifiedEncounter: boolean;
  replyFromAdvertiser?: string;
  status?: 'visible' | 'hidden';
}

export interface PendingListingChanges {
  title?: string;
  description?: string;
  photos?: string[];
  submittedAt: number;
}

export interface PlanRenewalRequest {
  planId: 'destacado' | 'vip_top';
  paymentRefNumber: string;
  paymentProofData?: string;
  submittedAt: number;
}

export interface AdminRecord {
  uid: string;
  email: string;
  grantedBy: string;
  createdAtLabel?: string;
}

export interface Listing {
  id: string;
  ownerId?: string;
  name: string;
  age: number;
  birthDate?: string; // YYYY-MM-DD (private/verified age source)
  category: CategoryType;
  tier?: ListingTier;
  tags?: string[];
  providerType: 'independiente' | 'agencia';
  agencyName?: string;
  region: string;
  regionSlug?: string;
  comuna: string;
  citySlug?: string;
  isTouring?: boolean;
  touringUntil?: string;
  title: string;
  description: string;
  photos: string[];
  thumbPhotos?: string[];
  videoUrl?: string;
  videoStoragePath?: string;
  phone: string;
  whatsapp: string;
  hourlyRateCLP: number;
  halfHourRateCLP?: number;
  rateUSD?: number;
  services: string[];
  whatTheyOfferDetails?: string[];
  nationality: string;
  heightCm?: number;
  hairColor?: string;
  includesPlace: boolean;
  doesHomeDelivery: boolean;
  isVerified: boolean;
  verifiedAt?: number; // Epoch ms — stamped on admin E-KYC approval
  isVIP: boolean;
  isTop: boolean;
  isElite?: boolean;
  planId?: 'basic' | 'destacado' | 'vip_top';
  viewsCount: number;
  whatsappClicks: number;
  rating: number;
  reviewsCount: number;
  reviews?: Review[];
  schedule: string;
  publishedAt: string;
  bumpedAt?: number;
  availableTodayUntil?: number; // Epoch ms — auto-expires after 6 hours
  expiresAt?: number; // Epoch ms — plan expiration
  pendingChanges?: PendingListingChanges;
  renewalRequest?: PlanRenewalRequest;
  status: 'active' | 'pending' | 'rejected' | 'paused' | 'expired';
  rejectionReason?: string;
  createdByAdmin?: boolean;
  kycBypassAdmin?: boolean;
}

export interface AdminDirectStory {
  id: string;
  listingId?: string;
  label: string;
  caption: string;
  imageUrl?: string;
  videoUrl?: string;
  linkUrl?: string;
  createdBy: string;
  createdAt: number;
}

export interface KycVerification {
  listingId: string;
  ownerId: string;
  ownerEmail: string;
  advertiserName: string;
  legalFullName?: string;
  birthDate?: string;
  advertiserRUT: string;
  idDocumentData?: string; // Front ID (WebP, EXIF stripped)
  idDocumentBackData?: string; // Back ID (WebP, EXIF stripped)
  selfieLivenessData?: string; // Selfie with ID + handwritten "RelaxChiloé + fecha"
  paymentProofData?: string;
  paymentRefNumber?: string;
  paymentAmountCLP?: number;
  planId: 'basic' | 'destacado' | 'vip_top';
  acceptedLegalAdult: boolean;
  acceptedConsentContent: boolean;
  acceptedNeutralPlatform: boolean;
  termsVersion?: string;
  kycStatus: 'pending' | 'approved' | 'rejected';
  reviewNotes?: string;
}

export interface AdReport {
  id: string;
  listingId: string;
  listingName: string;
  reporterId: string;
  targetType?: 'listing' | 'review' | 'forum_topic' | 'general';
  reason: 'fotos_falsas' | 'suplantacion' | 'menor_de_edad' | 'estafa' | 'doxxing' | 'otro';
  details: string;
  status: 'open' | 'resolved' | 'dismissed';
  adminNote?: string;
  createdAtLabel?: string;
}

export interface SecurityAuditLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  event: string;
  status: 'success' | 'warning' | 'danger' | 'info';
  details: string;
  timestamp: string;
}

export interface RegionData {
  id: string;
  name: string;
  comunas: string[];
}

export interface PricingPlan {
  id: string;
  name: string;
  priceCLP: number;
  durationDays: number;
  features: string[];
  badgeColor: string;
  isPopular?: boolean;
}

export interface ForumReply {
  id: string;
  topicId?: string;
  authorId?: string;
  author: string;
  date: string;
  content: string;
  isModerator?: boolean;
  status?: 'visible' | 'hidden';
}

export interface ForumTopic {
  id: string;
  authorId?: string;
  title: string;
  category: 'experiencias' | 'seguridad' | 'preguntas' | 'lista_negra';
  author: string;
  comuna: string;
  repliesCount: number;
  viewsCount: number;
  lastActivity: string;
  isPinned?: boolean;
  status?: 'visible' | 'hidden';
  content: string;
  replies?: ForumReply[];
}

export interface Story {
  id: string;
  authorId?: string;
  title: string;
  author: string;
  comuna: string;
  date: string;
  readsCount: number;
  likesCount: number;
  excerpt: string;
  content: string;
  tags: string[];
  status?: 'published' | 'hidden';
}

export interface MotelGuide {
  id: string;
  name: string;
  comuna: string;
  region: string;
  address: string;
  price3HoursCLP: number;
  priceOvernightCLP: number;
  rating: number;
  phone: string;
  whatsapp?: string;
  website?: string;
  features: string[];
  photo: string;
  discretionLevel: 'Máxima' | 'Alta' | 'Privada';
  active?: boolean;
  authorizationConfirmed?: boolean;
  authorizedBy?: string;
  isReferenceOnly?: boolean;
}
