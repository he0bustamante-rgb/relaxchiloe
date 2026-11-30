import React, { useState } from 'react';
import { Clock, Heart, PhoneCall, ShieldCheck, Star } from 'lucide-react';
import { Listing } from '../types';
import { isAvailableTodayActive } from '../utils/chileValidation';

interface ListingCardProps {
  listing: Listing;
  onSelect: (listing: Listing) => void;
  onWhatsAppClick: (listing: Listing) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (id: string) => void;
}

export const ListingCard: React.FC<ListingCardProps> = ({
  listing,
  onSelect,
  onWhatsAppClick,
  isFavorite,
  onToggleFavorite,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const formatCLP = (amount: number) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const isAvailableNow = isAvailableTodayActive(listing.availableTodayUntil);

  const statusTag = listing.isVIP
    ? listing.isVerified
      ? 'VIP · E-KYC'
      : 'Destacada VIP'
    : listing.isVerified
    ? 'Verificada E-KYC'
    : null;

  const primaryPhoto = listing.thumbPhotos?.[0] || listing.photos[0];

  return (
    <article
      className={`group relative bg-[#131115] rounded-2xl overflow-hidden border transition-all duration-200 hover:-translate-y-0.5 flex flex-col ${
        listing.isVIP
          ? 'border-[#D4AF37]/35 hover:border-[#D4AF37]/70'
          : 'border-white/[0.08] hover:border-white/[0.2]'
      }`}
    >
      {/* Editorial 3:4 Portrait Frame */}
      <div
        className="relative aspect-[3/4] w-full overflow-hidden bg-[#1A171D] cursor-pointer"
        onClick={() => onSelect(listing)}
      >
        {primaryPhoto && !imgFailed ? (
          <img
            src={primaryPhoto}
            alt={`${listing.name} en ${listing.comuna}`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-500 ease-out"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#1F1B24] via-[#131115] to-[#09080A] flex flex-col items-center justify-center p-6 text-center">
            <span className="font-editorial text-4xl text-[#D4AF37]/70 mb-2">
              {listing.name.charAt(0)}
            </span>
            <span className="text-xs text-[#A69F96]">{listing.name}</span>
          </div>
        )}

        {/* Measured Scrim for Crisp Typography Legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#09080A] via-[#09080A]/25 to-transparent pointer-events-none" />

        {/* Single Refined Editorial Top Label (Zero Badge Sandwich) */}
        {(statusTag || isAvailableNow) && (
          <div className="absolute top-3.5 left-3.5 z-10 px-2.5 py-1 rounded bg-[#09080A]/80 backdrop-blur-md border border-white/[0.1] flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-[#E5C668]">
            {isAvailableNow ? (
              <>
                <Clock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="text-emerald-300">Disponible hoy</span>
              </>
            ) : (
              <>
                {listing.isVerified && <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />}
                <span>{statusTag}</span>
              </>
            )}
          </div>
        )}

        {/* Clean Favorite Toggle */}
        {onToggleFavorite && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(listing.id);
            }}
            className={`absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-full backdrop-blur-md border flex items-center justify-center transition-colors cursor-pointer ${
              isFavorite
                ? 'bg-[#9F1239] border-[#BE123C] text-white'
                : 'bg-[#09080A]/65 border-white/15 text-white/80 hover:text-white hover:bg-[#09080A]/85'
            }`}
            aria-label={isFavorite ? 'Quitar de Favoritas' : 'Guardar en Favoritas'}
            title={isFavorite ? 'Quitar de Favoritas' : 'Guardar en Favoritas'}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-white' : ''}`} />
          </button>
        )}

        {/* Name & Quiet Metadata Overlay on Scrim */}
        <div className="absolute bottom-3.5 inset-x-4 z-10">
          <h3 className="font-editorial text-2xl font-semibold text-[#F5F1EB] leading-tight group-hover:text-[#E5C668] transition-colors">
            {listing.name}{' '}
            <span className="font-['Plus_Jakarta_Sans',sans-serif] text-xs font-normal text-[#D6CFC6]">
              {listing.age} años
            </span>
          </h3>
          <div className="mt-1 flex items-center gap-2 text-xs text-[#D6CFC6]">
            <span className="truncate">{listing.comuna}</span>
            <span aria-hidden="true" className="text-white/30">
              ·
            </span>
            <span className="inline-flex items-center gap-1 text-[#E5C668] tabular-nums">
              <Star className="w-3 h-3 fill-[#D4AF37] text-[#D4AF37]" />
              {listing.rating.toFixed(1)}
            </span>
            <span aria-hidden="true" className="text-white/30">
              ·
            </span>
            <span className="tabular-nums">{listing.photos.length} fotos</span>
          </div>
        </div>
      </div>

      {/* Clean Editorial Details Body */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <p
            onClick={() => onSelect(listing)}
            className="text-[13px] text-[#E5DFD7] line-clamp-2 leading-relaxed cursor-pointer hover:text-white transition-colors"
          >
            {listing.title}
          </p>

          <p className="text-xs text-[#A69F96] line-clamp-1">
            {listing.services.slice(0, 3).join(' · ')}
            {listing.services.length > 3 ? ` · +${listing.services.length - 3}` : ''}
          </p>
        </div>

        {/* Pricing + Direct Actions */}
        <div className="pt-3.5 border-t border-white/[0.08] flex items-center justify-between gap-2">
          <div>
            <span className="text-[11px] text-[#A69F96] block">Tarifa por hora</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[15px] font-semibold text-[#F5F1EB] font-mono tabular-nums">
                {formatCLP(listing.hourlyRateCLP)}
              </span>
              {listing.rateUSD && (
                <span className="text-[11px] text-[#D4AF37] font-mono tabular-nums">
                  USD ${listing.rateUSD}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onSelect(listing)}
              className="px-3 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[#F5F1EB] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ver ficha
            </button>

            <button
              onClick={() => onWhatsAppClick(listing)}
              title="Contactar vía WhatsApp"
              className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
