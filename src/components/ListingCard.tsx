import React, { useState } from 'react';
import { Heart, PhoneCall, Play, ShieldCheck } from 'lucide-react';
import { Listing } from '../types';
import { isAvailableTodayActive } from '../utils/chileValidation';
import { isPlainLeftClick } from '../utils/seoRoutes';

interface ListingCardProps {
  listing: Listing;
  onSelect: (listing: Listing) => void;
  onWhatsAppClick: (listing: Listing) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (id: string) => void;
  priority?: boolean;
}

export const ListingCard: React.FC<ListingCardProps> = ({
  listing,
  onSelect,
  onWhatsAppClick,
  isFavorite,
  onToggleFavorite,
  priority = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const formatPrice = () => {
    if (listing.hourlyRateCLP > 0) {
      return new Intl.NumberFormat('es-CL', {
        style: 'currency',
        currency: 'CLP',
        maximumFractionDigits: 0,
      }).format(listing.hourlyRateCLP);
    }
    if (listing.rateUSD && listing.rateUSD > 0) {
      return `USD $${listing.rateUSD}`;
    }
    return 'Consultar';
  };

  const isAvailableNow = isAvailableTodayActive(listing.availableTodayUntil);
  const hasVideo = Boolean(listing.videoUrl);
  const isVipOrElite = Boolean(
    listing.isVIP || listing.isElite || listing.tier === 'vip' || listing.tier === 'elite'
  );

  // Strict max 1 priority top-left badge: Video > HOY > ELITE > VIP > TOP
  const priorityBadge: { label: string; isVideo?: boolean; className: string } | null = hasVideo
    ? {
        label: 'Video',
        isVideo: true,
        className: 'bg-[#09080A]/85 border-[#D4AF37]/65 text-[#E5C668]',
      }
    : isAvailableNow
    ? {
        label: 'HOY',
        className: 'bg-emerald-950/85 border-emerald-400/45 text-emerald-300',
      }
    : listing.isElite || listing.tier === 'elite' || listing.category === 'elite'
    ? {
        label: 'ELITE',
        className: 'bg-[#09080A]/85 border-[#D4AF37]/60 text-[#E5C668]',
      }
    : listing.isVIP || listing.tier === 'vip'
    ? {
        label: 'VIP',
        className: 'bg-[#09080A]/85 border-[#D4AF37]/50 text-[#D4AF37]',
      }
    : listing.isTop || listing.tier === 'top'
    ? {
        label: 'TOP',
        className: 'bg-[#09080A]/85 border-white/25 text-[#F5F1EB]',
      }
    : null;

  const primaryPhoto = listing.thumbPhotos?.[0] || listing.photos[0];
  const shortComuna = listing.comuna.replace(/\s*\(.*?\)\s*/g, '').trim();

  const profileHref = `/perfil/${listing.id}`;

  return (
    <article
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`group relative aspect-[3/4] w-full rounded-xl sm:rounded-2xl overflow-hidden bg-[#131115] border transition-colors duration-200 cursor-pointer ${
        isVipOrElite
          ? 'border-[#D4AF37]/40 hover:border-[#D4AF37]/80'
          : 'border-white/[0.08] hover:border-[#D4AF37]/45'
      }`}
    >
      {/* Real crawlable profile link covering the entire card without nesting interactive buttons */}
      <a
        href={profileHref}
        onClick={(e) => {
          if (isPlainLeftClick(e)) {
            e.preventDefault();
            onSelect(listing);
          }
        }}
        aria-label={`Ver perfil de ${listing.name}, ${listing.age} años en ${shortComuna}`}
        className="absolute inset-0 z-[5] rounded-xl sm:rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D4AF37]"
      />
      {/* Full-bleed 3:4 Portrait Photography (with subtle Ken Burns on VIP/Elite) */}
      {primaryPhoto && !imgFailed ? (
        <img
          src={primaryPhoto}
          alt={`${listing.name}, ${listing.age} años en ${listing.comuna}`}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          onError={() => setImgFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover object-top transition-transform duration-300 ease-out ${
            isVipOrElite && !hasVideo
              ? 'animate-ken-burns-card'
              : 'group-hover:scale-[1.04]'
          }`}
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#1F1B24] via-[#131115] to-[#09080A] flex flex-col items-center justify-center p-4 text-center">
          <span className="font-editorial text-4xl text-[#D4AF37]/70 mb-1">
            {listing.name.charAt(0)}
          </span>
          <span className="text-xs text-[#A69F96] truncate max-w-full">{listing.name}</span>
        </div>
      )}

      {/* Desktop Hover Silent Video Loop Preview */}
      {hasVideo && isHovered && (
        <video
          src={listing.videoUrl}
          poster={primaryPhoto}
          autoPlay
          muted
          loop
          playsInline
          className="hidden sm:block absolute inset-0 w-full h-full object-cover object-top z-[1]"
        />
      )}

      {/* Measured Scrim for Crisp WCAG AA Contrast on ~165px Mobile Cards */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-[2] bg-gradient-to-t from-[#09080A] via-[#09080A]/40 to-[#09080A]/15 pointer-events-none"
      />

      {/* Top Row: Max 1 Priority Badge (Left) + Discreet Favorite (Right) */}
      <div className="absolute top-2.5 inset-x-2.5 z-10 flex items-center justify-between gap-2 pointer-events-none">
        <div>
          {priorityBadge && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold tracking-[0.14em] uppercase backdrop-blur-md border ${priorityBadge.className}`}
            >
              {priorityBadge.isVideo && <Play className="w-2.5 h-2.5 fill-current shrink-0" />}
              <span>{priorityBadge.label}</span>
            </span>
          )}
        </div>

        {onToggleFavorite && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(listing.id);
            }}
            className={`pointer-events-auto w-8 h-8 sm:w-9 sm:h-9 rounded-full backdrop-blur-md border flex items-center justify-center transition-colors cursor-pointer ${
              isFavorite
                ? 'bg-[#9F1239] border-[#BE123C] text-white'
                : 'bg-[#09080A]/65 border-white/15 text-white/85 hover:text-white hover:bg-[#09080A]/90'
            }`}
            aria-label={isFavorite ? 'Quitar de Favoritas' : 'Guardar en Favoritas'}
            title={isFavorite ? 'Quitar de Favoritas' : 'Guardar en Favoritas'}
          >
            <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isFavorite ? 'fill-white' : ''}`} />
          </button>
        )}
      </div>

      {/* Desktop-Only Hover Quick WhatsApp Button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onWhatsAppClick(listing);
        }}
        title="Contactar vía WhatsApp"
        aria-label={`Contactar a ${listing.name} por WhatsApp`}
        className="hidden sm:flex items-center gap-1.5 absolute bottom-[62px] right-3 z-20 px-2.5 py-1.5 rounded-lg bg-emerald-600/95 hover:bg-emerald-500 text-white text-[11px] font-semibold shadow-lg opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-200 cursor-pointer"
      >
        <PhoneCall className="w-3.5 h-3.5 shrink-0" />
        <span>WhatsApp</span>
      </button>

      {/* Bottom 2-Line Editorial Metadata Overlay */}
      <div className="absolute bottom-0 inset-x-0 z-[6] p-2.5 sm:p-3.5 space-y-0.5 pointer-events-none">
        {/* Line 1: Name + Age + Verified E-KYC Icon */}
        <div className="flex items-center gap-1.5 min-w-0">
          <h3 className="font-editorial text-lg sm:text-[21px] font-semibold text-[#F5F1EB] group-hover:text-[#E5C668] transition-colors leading-tight truncate">
            {listing.name}
          </h3>
          <span className="font-mono text-[11px] sm:text-xs text-[#D6CFC6] tabular-nums shrink-0">
            {listing.age}
          </span>
          {listing.isVerified && (
            <ShieldCheck
              className="w-3.5 h-3.5 text-[#D4AF37] shrink-0"
              aria-label="Verificada E-KYC"
            />
          )}
        </div>

        {/* Line 2: Comuna + De paso (if touring) + 1h Rate CLP/USD */}
        <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs">
          <span className="text-[#D6CFC6] truncate inline-flex items-center gap-1.5 min-w-0">
            <span className="truncate">{shortComuna}</span>
            {listing.isTouring && (
              <span className="shrink-0 px-1.5 py-0.2 rounded bg-[#D4AF37]/20 border border-[#D4AF37]/45 text-[#E5C668] text-[9px] font-semibold uppercase tracking-wider">
                De paso
              </span>
            )}
          </span>
          <span className="font-mono font-semibold text-[#E5C668] tabular-nums shrink-0">
            {formatPrice()}
          </span>
        </div>
      </div>
    </article>
  );
};
