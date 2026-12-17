import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  PhoneCall,
  ShieldCheck,
  Crown,
  MapPin,
  Clock,
  Eye,
  MessageCircle,
  Share2,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Star,
  LogIn,
  Flag,
  Reply,
  Bed,
  Play,
} from 'lucide-react';
import { AdReport, Listing, Review } from '../types';
import { useAuth } from '../contexts/AuthContext';
import {
  addListingReview,
  replyToListingReview,
  subscribeListingReviews,
} from '../services/api';
import {
  detectDoxxingContent,
  formatRemainingHours,
  isAvailableTodayActive,
} from '../utils/chileValidation';
import { ReportModal } from './ReportModal';

interface ListingDetailModalProps {
  listing: Listing | null;
  onClose: () => void;
  onWhatsAppClick: (listing: Listing) => void;
  onNotify?: (msg: string) => void;
  onOpenMotels?: () => void;
}

export const ListingDetailModal: React.FC<ListingDetailModalProps> = ({
  listing,
  onClose,
  onWhatsAppClick,
  onNotify,
  onOpenMotels,
}) => {
  const { user, openAuthModal } = useAuth();

  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [showVideo, setShowVideo] = useState(false);
  const [activeTab, setActiveTab] = useState<'info' | 'reviews'>('info');
  const [copiedLink, setCopiedLink] = useState(false);

  // Touch swipe tracking for mobile gallery
  const touchStartX = useRef<number | null>(null);

  // Real-time Firestore reviews
  const [firestoreReviews, setFirestoreReviews] = useState<Review[]>([]);
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState<string | null>(null);

  // Advertiser reply to a review
  const [replyingReviewId, setReplyingReviewId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyBusy, setReplyBusy] = useState(false);

  // Shared unauthenticated-capable ReportModal state
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [reportTargetType, setReportTargetType] = useState<'listing' | 'review'>('listing');
  const [reportReason, setReportReason] = useState<AdReport['reason']>('fotos_falsas');
  const [reportInitialDetails, setReportInitialDetails] = useState('');

  const isFirestoreBacked = Boolean(listing?.ownerId);

  useEffect(() => {
    setActivePhotoIndex(0);
    setShowVideo(false);
    setActiveTab('info');
    setIsReportOpen(false);
    setReportTargetType('listing');
    setReportInitialDetails('');
    setReviewFeedback(null);
    setFirestoreReviews([]);
    setReplyingReviewId(null);
    setReplyText('');
  }, [listing?.id]);

  // Body scroll lock + Escape & ArrowLeft/ArrowRight gallery keyboard navigation
  useEffect(() => {
    if (!listing) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isReportOpen) return;
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (listing.photos.length > 1) {
        if (e.key === 'ArrowLeft') {
          setActivePhotoIndex((prev) => (prev === 0 ? listing.photos.length - 1 : prev - 1));
        } else if (e.key === 'ArrowRight') {
          setActivePhotoIndex((prev) => (prev === listing.photos.length - 1 ? 0 : prev + 1));
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [listing, isReportOpen, onClose]);

  useEffect(() => {
    if (!listing || !isFirestoreBacked) return;
    const unsubscribe = subscribeListingReviews(listing.id, setFirestoreReviews);
    return () => unsubscribe();
  }, [listing?.id, isFirestoreBacked]);

  if (!listing) return null;

  const verifiedMonthLabel = (() => {
    if (!listing.isVerified) return null;
    const dateObj = listing.verifiedAt
      ? new Date(listing.verifiedAt)
      : listing.publishedAt
      ? new Date(listing.publishedAt)
      : null;
    if (!dateObj || Number.isNaN(dateObj.getTime())) return 'E-KYC Verificada';
    const monthYear = dateObj.toLocaleDateString('es-CL', { month: 'short', year: 'numeric' });
    return `E-KYC · ${monthYear.charAt(0).toUpperCase()}${monthYear.slice(1)}`;
  })();

  const isAvailableNow = isAvailableTodayActive(listing.availableTodayUntil);
  const isListingOwner = Boolean(user && listing.ownerId && user.uid === listing.ownerId);
  const userAlreadyReviewed = Boolean(
    user && firestoreReviews.some((rev) => rev.authorId === user.uid || rev.id === user.uid)
  );

  const combinedReviews: Review[] = [
    ...firestoreReviews,
    ...(listing.reviews || []).filter(
      (legacy) => !firestoreReviews.some((live) => live.id === legacy.id)
    ),
  ];

  const formatCLP = (amount?: number) => {
    if (!amount) return 'A convenir';
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const goPrevPhoto = () => {
    setActivePhotoIndex((prev) => (prev === 0 ? listing.photos.length - 1 : prev - 1));
  };

  const goNextPhoto = () => {
    setActivePhotoIndex((prev) => (prev === listing.photos.length - 1 ? 0 : prev + 1));
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || listing.photos.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    if (Math.abs(delta) > 40) {
      if (delta < 0) goNextPhoto();
      else goPrevPhoto();
    }
    touchStartX.current = null;
  };

  const handleCopyShare = () => {
    const shareUrl = `${window.location.origin}/perfil/${listing.id}`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewFeedback(null);

    if (!user) {
      openAuthModal();
      return;
    }

    if (userAlreadyReviewed) {
      setReviewFeedback('Ya publicaste una reseña verificada en este perfil (máximo 1 por cuenta).');
      return;
    }

    if (reviewComment.trim().length < 5) {
      setReviewFeedback('Escribe al menos 5 caracteres para publicar tu opinión.');
      return;
    }

    const doxxingAlert = detectDoxxingContent(reviewComment);
    if (doxxingAlert) {
      setReviewFeedback(doxxingAlert);
      return;
    }

    if (!isFirestoreBacked) {
      setReviewFeedback(
        'Este perfil corresponde al catálogo base inicial. Las reseñas en vivo están habilitadas para perfiles guardados en el servidor.'
      );
      return;
    }

    setReviewBusy(true);
    try {
      await addListingReview(
        listing.id,
        reviewAuthor.trim() || user.displayName || 'Cliente Verificado',
        reviewRating,
        reviewComment.trim()
      );
      setReviewComment('');
      setReviewAuthor('');
      setReviewFeedback('✓ Tu reseña verificada fue publicada.');
      if (onNotify) onNotify('Tu reseña fue publicada exitosamente.');
    } catch (err) {
      setReviewFeedback(
        err instanceof Error ? err.message : 'No se pudo enviar tu reseña. Intenta nuevamente.'
      );
    } finally {
      setReviewBusy(false);
    }
  };

  const handleSubmitAdvertiserReply = async (reviewId: string) => {
    if (!replyText.trim()) return;
    const doxxingAlert = detectDoxxingContent(replyText);
    if (doxxingAlert) {
      setReviewFeedback(doxxingAlert);
      return;
    }
    setReplyBusy(true);
    try {
      await replyToListingReview(listing.id, reviewId, replyText.trim());
      setReplyingReviewId(null);
      setReplyText('');
      if (onNotify) onNotify('Respuesta publicada en la reseña.');
    } catch (err) {
      setReviewFeedback(
        err instanceof Error ? err.message : 'No se pudo responder la reseña.'
      );
    } finally {
      setReplyBusy(false);
    }
  };

  const openReviewReport = (rev: Review) => {
    setReportTargetType('review');
    setReportReason('doxxing');
    setReportInitialDetails(`Reporte de reseña de "${rev.author}": `);
    setIsReportOpen(true);
  };

  const openListingReport = () => {
    setReportTargetType('listing');
    setReportReason('fotos_falsas');
    setReportInitialDetails('');
    setIsReportOpen(true);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-6 bg-black/85 backdrop-blur-sm overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl bg-[#131115] border-0 sm:border sm:border-white/[0.1] rounded-none sm:rounded-2xl shadow-2xl overflow-hidden my-auto text-[#F5F1EB] flex flex-col md:flex-row min-h-screen sm:min-h-0 sm:max-h-[92vh]"
      >
        {/* Close Button Top Right */}
        <button
          onClick={onClose}
          className="absolute top-3.5 right-3.5 z-30 w-10 h-10 rounded-full bg-[#09080A]/80 hover:bg-[#09080A] text-white backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer border border-white/15"
          aria-label="Cerrar ficha"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left Side: Touch-Swipe Photo Gallery */}
        <div className="w-full md:w-1/2 bg-[#09080A] flex flex-col justify-between relative overflow-hidden shrink-0">
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="relative flex-1 min-h-[380px] md:min-h-[480px] flex items-center justify-center bg-black select-none"
          >
            {showVideo && listing.videoUrl ? (
              <video
                src={listing.videoUrl}
                poster={listing.photos[0]}
                controls
                autoPlay
                muted
                loop
                playsInline
                className="w-full h-full object-cover max-h-[540px] bg-black"
              />
            ) : (
              <img
                src={listing.photos[activePhotoIndex] || listing.photos[0]}
                alt={`${listing.name} foto ${activePhotoIndex + 1}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top max-h-[540px]"
              />
            )}

            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#09080A]/85 to-transparent pointer-events-none" />

            {!showVideo && listing.photos.length > 1 && (
              <>
                <button
                  onClick={goPrevPhoto}
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#09080A]/70 hover:bg-[#09080A]/95 text-white backdrop-blur-sm border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
                  aria-label="Foto anterior"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={goNextPhoto}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#09080A]/70 hover:bg-[#09080A]/95 text-white backdrop-blur-sm border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
                  aria-label="Siguiente foto"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded bg-[#09080A]/75 text-[11px] text-[#D6CFC6] tabular-nums border border-white/10">
                  {activePhotoIndex + 1} / {listing.photos.length}
                </span>
              </>
            )}

            {listing.videoUrl && !showVideo && (
              <button
                type="button"
                onClick={() => setShowVideo(true)}
                className="absolute bottom-3 left-3 px-3 py-1.5 rounded-lg bg-[#09080A]/85 hover:bg-[#D4AF37] text-[#E5C668] hover:text-[#09080A] border border-[#D4AF37]/50 backdrop-blur-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Ver Video</span>
              </button>
            )}

            {/* Clean Top Editorial Label */}
            {(listing.isVIP || listing.isVerified || isAvailableNow) && (
              <div className="absolute top-4 left-4 px-3 py-1 rounded bg-[#09080A]/80 backdrop-blur-md border border-white/15 flex items-center gap-1.5 text-xs font-medium text-[#E5C668]">
                {isAvailableNow ? (
                  <>
                    <Clock className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-300">
                      Disponible hoy ({formatRemainingHours(listing.availableTodayUntil)})
                    </span>
                  </>
                ) : (
                  <>
                    {listing.isVIP && <Crown className="w-3.5 h-3.5 text-[#D4AF37]" />}
                    {listing.isVerified && <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37]" />}
                    <span>
                      {listing.isVIP && listing.isVerified
                        ? 'VIP · 100% Verificada'
                        : listing.isVIP
                        ? 'Destacada VIP'
                        : '100% Verificada'}
                    </span>
                  </>
                )}
              </div>
            )}
          </div>

          {(listing.photos.length > 1 || Boolean(listing.videoUrl)) && (
            <div className="p-3 bg-[#09080A] border-t border-white/[0.08] flex items-center gap-2 overflow-x-auto">
              {listing.videoUrl && (
                <button
                  type="button"
                  onClick={() => setShowVideo(true)}
                  className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 bg-[#131115] ${
                    showVideo
                      ? 'border-[#D4AF37] text-[#E5C668]'
                      : 'border-white/15 text-[#D6CFC6] hover:border-[#D4AF37]/60'
                  }`}
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span className="text-[9px] font-semibold uppercase tracking-wider">Video</span>
                </button>
              )}
              {listing.photos.map((photo, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setShowVideo(false);
                    setActivePhotoIndex(idx);
                  }}
                  className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                    !showVideo && activePhotoIndex === idx
                      ? 'border-[#D4AF37] opacity-100'
                      : 'border-white/10 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img
                    src={listing.thumbPhotos?.[idx] || photo}
                    alt={`miniatura ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Side: Profile Details, Reviews & Report Drawer */}
        <div className="w-full md:w-1/2 flex flex-col justify-between md:max-h-[92vh]">
          <div className="p-5 sm:p-7 overflow-y-auto flex-1 pb-28 md:pb-6">
            {/* Header */}
            <div className="border-b border-white/[0.08] pb-3.5 mb-3.5">
              <div className="flex items-center justify-between mb-1">
                <h2 className="font-editorial text-3xl font-semibold text-[#F5F1EB] flex items-baseline gap-2">
                  {listing.name}
                  <span className="font-['Plus_Jakarta_Sans',sans-serif] text-xs font-normal text-[#A69F96]">
                    {listing.age} años
                  </span>
                </h2>
                <div className="flex items-center gap-1.5 text-xs text-[#A69F96] pr-8 md:pr-6 tabular-nums">
                  <Eye className="w-3.5 h-3.5" />
                  <span>{listing.viewsCount.toLocaleString()}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-[#D6CFC6]">
                <span className="flex items-center gap-1 text-[#E5C668] font-medium">
                  <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" />
                  {listing.comuna}
                </span>

                {listing.isTouring && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#E5C668] text-[10px] font-semibold uppercase tracking-wider">
                    De paso{listing.touringUntil ? ` · ${listing.touringUntil}` : ''}
                  </span>
                )}

                <span className="flex items-center gap-1 text-[#A69F96]">
                  <Clock className="w-3.5 h-3.5" />
                  {listing.schedule}
                </span>

                <span className="flex items-center gap-1 text-[#E5C668] font-semibold tabular-nums">
                  ★ {listing.rating.toFixed(1)} ({Math.max(combinedReviews.length, listing.reviewsCount)})
                </span>

                {verifiedMonthLabel && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    {verifiedMonthLabel}
                  </span>
                )}
              </div>
            </div>

            {/* Tab Switcher */}
            <div className="flex gap-2 border-b border-white/[0.08] pb-2.5 mb-4">
              <button
                onClick={() => setActiveTab('info')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'info'
                    ? 'bg-[#D4AF37] text-[#09080A]'
                    : 'bg-[#1A171D] text-[#A69F96] hover:text-white border border-white/[0.06]'
                }`}
              >
                Ficha & Tarifas
              </button>
              <button
                onClick={() => setActiveTab('reviews')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'reviews'
                    ? 'bg-[#D4AF37] text-[#09080A]'
                    : 'bg-[#1A171D] text-[#A69F96] hover:text-white border border-white/[0.06]'
                }`}
              >
                <Star className="w-3.5 h-3.5" />
                Reseñas ({combinedReviews.length})
              </button>
            </div>

            {activeTab === 'info' ? (
              <>
                <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-[#09080A] border border-white/[0.08] text-center text-xs mb-4">
                  <div>
                    <span className="text-[10px] text-[#A69F96] block">Nacionalidad</span>
                    <span className="font-semibold text-[#F5F1EB]">{listing.nationality || 'Chilena'}</span>
                  </div>
                  <div className="border-x border-white/[0.08]">
                    <span className="text-[10px] text-[#A69F96] block">Estatura</span>
                    <span className="font-semibold text-[#F5F1EB] tabular-nums">
                      {listing.heightCm ? `${listing.heightCm} cm` : '165 cm'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#A69F96] block">Modalidad</span>
                    <span className="font-semibold text-[#E5C668] capitalize">
                      {listing.providerType || 'Independiente'}
                    </span>
                  </div>
                </div>

                <h3 className="text-sm font-semibold text-[#E5C668] mb-2">{listing.title}</h3>

                <div className="text-xs text-[#D6CFC6] leading-relaxed mb-4 whitespace-pre-line bg-[#09080A]/60 p-3.5 rounded-xl border border-white/[0.06]">
                  {listing.description}
                </div>

                {/* Rates */}
                <div className="bg-[#09080A] border border-white/[0.08] rounded-xl p-3.5 mb-4">
                  <h4 className="text-[11px] uppercase tracking-wider text-[#A69F96] font-semibold mb-2.5 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                    Tarifas Referenciales (CLP)
                  </h4>
                  <div className="grid grid-cols-2 gap-2.5 text-center">
                    {listing.halfHourRateCLP && (
                      <div className="bg-[#131115] p-2.5 rounded-lg border border-white/[0.06]">
                        <span className="text-[10px] text-[#A69F96] block">30 Minutos</span>
                        <span className="text-sm font-semibold text-[#F5F1EB] font-mono tabular-nums">
                          {formatCLP(listing.halfHourRateCLP)}
                        </span>
                      </div>
                    )}
                    <div className="bg-[#131115] p-2.5 rounded-lg border border-[#D4AF37]/35">
                      <span className="text-[10px] text-[#E5C668] font-medium block">
                        1 Hora Completa
                      </span>
                      <span className="text-base font-bold text-[#F5F1EB] font-mono tabular-nums">
                        {formatCLP(listing.hourlyRateCLP)}
                      </span>
                    </div>
                  </div>
                </div>

                {listing.whatTheyOfferDetails && listing.whatTheyOfferDetails.length > 0 && (
                  <div className="mb-4 bg-[#D4AF37]/[0.06] border border-[#D4AF37]/20 p-3.5 rounded-xl">
                    <h4 className="text-[11px] uppercase tracking-wider text-[#E5C668] font-semibold mb-2">
                      Detalles Destacados
                    </h4>
                    <ul className="space-y-1.5 text-xs text-[#E5DFD7]">
                      {listing.whatTheyOfferDetails.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-[#D4AF37] font-bold">·</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="mb-4">
                  <h4 className="text-[11px] uppercase tracking-wider text-[#A69F96] font-semibold mb-2">
                    Servicios Incluidos
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {listing.services.map((srv, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-[#1A171D] text-[#D6CFC6] border border-white/[0.06]"
                      >
                        <CheckCircle2 className="w-3 h-3 text-[#D4AF37]" />
                        {srv}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Organic Directory ↔ Motels Bridge when advertiser visits hotels/cabins */}
                {listing.doesHomeDelivery && onOpenMotels && (
                  <div className="mb-4 p-3.5 rounded-xl bg-[#09080A] border border-[#D4AF37]/25 flex items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 text-xs">
                      <Bed className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-[#F5F1EB] block">
                          Atiende en hoteles y cabañas privadas
                        </strong>
                        <span className="text-[11px] text-[#A69F96]">
                          Explora recintos discretos reales en Chiloé con estacionamiento privado.
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenMotels();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 border border-[#D4AF37]/40 text-[#E5C668] text-[11px] font-semibold shrink-0 cursor-pointer transition-colors"
                    >
                      Ver Moteles
                    </button>
                  </div>
                )}
              </>
            ) : (
              /* Reviews Tab */
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs uppercase font-semibold text-[#A69F96] tracking-wider">
                    Opiniones Verificadas
                  </h4>
                  <span className="text-[11px] text-[#A69F96]">
                    Máx. 1 reseña por usuario
                  </span>
                </div>

                <div className="space-y-2.5 max-h-[240px] overflow-y-auto pr-1">
                  {combinedReviews.length > 0 ? (
                    combinedReviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="p-3.5 rounded-xl bg-[#09080A] border border-white/[0.08] text-xs space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#F5F1EB] flex items-center gap-1.5">
                            {rev.author}
                            {rev.verifiedEncounter && (
                              <span className="text-[10px] text-emerald-400 font-medium">
                                · Verificada
                              </span>
                            )}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-[#D4AF37]">{'★'.repeat(rev.rating)}</span>
                            {isFirestoreBacked && (
                              <button
                                onClick={() => openReviewReport(rev)}
                                title="Reportar reseña abusiva o doxxing"
                                className="text-[#A69F96] hover:text-rose-400 cursor-pointer"
                              >
                                <Flag className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>

                        <p className="text-[#D6CFC6] leading-relaxed">{rev.comment}</p>

                        {rev.replyFromAdvertiser ? (
                          <div className="pt-2 border-t border-white/[0.06] text-[11px] text-[#E5C668]">
                            <strong>Respuesta de {listing.name}:</strong> «{rev.replyFromAdvertiser}»
                          </div>
                        ) : isListingOwner && isFirestoreBacked ? (
                          replyingReviewId === rev.id ? (
                            <div className="pt-2 border-t border-white/[0.06] flex gap-2">
                              <input
                                type="text"
                                value={replyText}
                                onChange={(e) => setReplyText(e.target.value)}
                                placeholder="Escribe tu respuesta como anunciante..."
                                maxLength={600}
                                className="flex-1 bg-[#131115] border border-white/10 rounded-lg px-2.5 py-1.5 text-[11px] text-white"
                              />
                              <button
                                type="button"
                                disabled={replyBusy}
                                onClick={() => handleSubmitAdvertiserReply(rev.id)}
                                className="px-3 py-1.5 rounded-lg bg-[#D4AF37] text-[#09080A] font-semibold text-[11px] cursor-pointer"
                              >
                                Enviar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setReplyingReviewId(rev.id);
                                setReplyText('');
                              }}
                              className="inline-flex items-center gap-1 text-[11px] text-[#D4AF37] hover:text-[#E5C668] cursor-pointer"
                            >
                              <Reply className="w-3 h-3" />
                              Responder como anunciante
                            </button>
                          )
                        ) : null}
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-[#A69F96] py-4 text-center">
                      Aún no hay reseñas para este perfil. Sé el primero en compartir tu experiencia.
                    </p>
                  )}
                </div>

                {/* Add Review Form */}
                {!user ? (
                  <div className="bg-[#09080A] p-4 rounded-xl border border-white/[0.08] text-xs flex items-center justify-between gap-3">
                    <span className="text-[#D6CFC6]">
                      Inicia sesión con tu cuenta verificada para dejar una reseña.
                    </span>
                    <button
                      onClick={openAuthModal}
                      className="px-3.5 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      Ingresar
                    </button>
                  </div>
                ) : userAlreadyReviewed ? (
                  <div className="bg-emerald-500/10 border border-emerald-500/30 p-3.5 rounded-xl text-xs text-emerald-300">
                    ✓ Ya registraste tu reseña verificada en este perfil (máximo 1 reseña por cuenta).
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmitReview}
                    className="bg-[#09080A] p-3.5 rounded-xl border border-white/[0.08] text-xs space-y-2.5"
                  >
                    <span className="font-semibold text-[#F5F1EB] block">Dejar una Opinión:</span>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder={user.displayName || 'Tu apodo...'}
                        value={reviewAuthor}
                        onChange={(e) => setReviewAuthor(e.target.value)}
                        className="w-1/2 bg-[#131115] border border-white/[0.08] rounded-lg px-2.5 py-2 text-white focus:outline-none focus:border-[#D4AF37]"
                      />
                      <select
                        value={reviewRating}
                        onChange={(e) => setReviewRating(Number(e.target.value))}
                        className="w-1/2 bg-[#131115] border border-white/[0.08] rounded-lg px-2.5 py-2 text-white focus:outline-none focus:border-[#D4AF37]"
                      >
                        <option value={5}>★★★★★ (5 estrellas)</option>
                        <option value={4}>★★★★☆ (4 estrellas)</option>
                        <option value={3}>★★★☆☆ (3 estrellas)</option>
                        <option value={2}>★★☆☆☆ (2 estrellas)</option>
                        <option value={1}>★☆☆☆☆ (1 estrella)</option>
                      </select>
                    </div>
                    <textarea
                      rows={2}
                      required
                      minLength={5}
                      placeholder="Cuenta tu experiencia (puntualidad, trato, discreción). Prohibido publicar datos privados."
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      className="w-full bg-[#131115] border border-white/[0.08] rounded-lg px-2.5 py-2 text-white resize-none focus:outline-none focus:border-[#D4AF37]"
                    />
                    <div className="flex justify-between items-center gap-2">
                      {reviewFeedback && (
                        <span
                          className={`text-[11px] ${
                            reviewFeedback.startsWith('✓') ? 'text-emerald-400' : 'text-amber-300'
                          }`}
                        >
                          {reviewFeedback}
                        </span>
                      )}
                      <button
                        type="submit"
                        disabled={reviewBusy}
                        className="ml-auto px-4 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] font-semibold cursor-pointer disabled:opacity-50"
                      >
                        {reviewBusy ? 'Publicando...' : 'Enviar Reseña'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>

          {/* Sticky Mobile & Desktop Contact Action Bar */}
          <div className="fixed md:static bottom-0 inset-x-0 z-20 p-4 sm:px-7 bg-[#131115]/95 md:bg-[#131115] backdrop-blur-xl border-t border-white/[0.08] flex flex-col gap-2 shrink-0 pb-[calc(1rem+env(safe-area-inset-bottom))] md:pb-5">
            <button
              onClick={() => onWhatsAppClick(listing)}
              className="w-full min-h-[44px] py-3 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Contactar por WhatsApp (+56 9)</span>
            </button>

            <div className="flex gap-2">
              <a
                href={`tel:${listing.phone}`}
                className="flex-1 min-h-[40px] py-2 px-3 rounded-lg bg-[#1A171D] hover:bg-white/[0.1] text-[#F5F1EB] border border-white/[0.08] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
              >
                <PhoneCall className="w-3.5 h-3.5 text-emerald-400" />
                <span className="truncate">{listing.phone}</span>
              </a>

              <button
                onClick={handleCopyShare}
                className="min-h-[40px] px-3 py-2 rounded-lg bg-[#1A171D] hover:bg-white/[0.1] text-[#D6CFC6] border border-white/[0.08] text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                {copiedLink ? '¡Copiado!' : 'Compartir'}
              </button>

              <button
                onClick={openListingReport}
                className="min-h-[40px] min-w-[40px] px-2.5 rounded-lg bg-[#1A171D] hover:bg-rose-950/40 text-[#A69F96] hover:text-rose-400 border border-white/[0.08] text-xs flex items-center justify-center transition-colors cursor-pointer"
                title="Reportar anuncio o solicitar baja (sin registro)"
                aria-label="Reportar anuncio"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Shared Unauthenticated-Capable Report Modal */}
      <ReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        targetId={isFirestoreBacked ? listing.id : 'general'}
        targetName={listing.name}
        targetType={reportTargetType}
        defaultReason={reportReason}
        initialDetails={reportInitialDetails}
        onSubmitted={(msg) => {
          if (onNotify) onNotify(msg);
        }}
      />
    </div>
  );
};
