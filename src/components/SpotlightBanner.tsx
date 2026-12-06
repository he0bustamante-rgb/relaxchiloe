import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bed,
  ChevronLeft,
  ChevronRight,
  Crown,
  PhoneCall,
  Play,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CategoryType, Listing } from '../types';
import { SiteMediaMap } from '../services/api';
import {
  EXACT_RELAX_SECTIONS,
  HERO_BANNER_IMAGE,
  MOTEL_SUITE_IMAGE,
  SPOTLIGHT_FOUNDERS_IMAGE,
  STORY_CHILOE_VIP_IMAGE,
  STORY_FOUNDERS_IMAGE,
} from '../constants/catalogConfig';
import { ViewportVideo } from './ViewportVideo';

interface SpotlightBannerProps {
  listings: Listing[];
  siteMedia?: SiteMediaMap;
  onSelectListing: (listing: Listing) => void;
  onWhatsAppClick: (listing: Listing) => void;
  onOpenPublish: () => void;
  onOpenMotels: () => void;
  onSelectCategory?: (categoryId: CategoryType) => void;
  onFilterWithVideo?: () => void;
}

interface SpotlightSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  accentImageUrl?: string;
  videoUrl?: string;
  ctaLabel: string;
  kind: 'listing' | 'founders' | 'motels' | 'category' | 'video_filter';
  categoryId?: CategoryType;
  listing?: Listing;
  linkUrl?: string;
}

const SLIDE_INTERVAL_MS = 4200;

export const SpotlightBanner: React.FC<SpotlightBannerProps> = ({
  listings,
  siteMedia = {},
  onSelectListing,
  onWhatsAppClick,
  onOpenPublish,
  onOpenMotels,
  onSelectCategory,
  onFilterWithVideo,
}) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [failedVideos, setFailedVideos] = useState<Record<string, boolean>>({});

  const markVideoFailed = (url: string) => {
    setFailedVideos((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  const slides: SpotlightSlide[] = useMemo(() => {
    const vipListings = listings.filter((item) => item.isElite || item.isVIP);
    const videoListings = [...listings]
      .filter((item) => Boolean(item.videoUrl))
      .sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));

    const topVipWithVideo = vipListings.find((item) => Boolean(item.videoUrl)) || vipListings[0];
    const newestVideoListing = videoListings[0];
    const masajesListing = listings.find((item) => item.category === 'masajistas');

    const masajesImg =
      EXACT_RELAX_SECTIONS.find((s) => s.id === 'masajistas')?.avatarUrl || STORY_CHILOE_VIP_IMAGE;
    const creadorasImg =
      EXACT_RELAX_SECTIONS.find((s) => s.id === 'creadoras_contenido')?.avatarUrl ||
      STORY_FOUNDERS_IMAGE;

    // Slide 1: Portada VIP (Admin hero video OR top VIP listing video OR luminous editorial photo)
    const slide1Video = siteMedia.slide_1_vip?.videoUrl || topVipWithVideo?.videoUrl;
    const slide1: SpotlightSlide = topVipWithVideo
      ? {
          id: 'slide-1-vip',
          eyebrow: slide1Video
            ? `Video Hero VIP · ${topVipWithVideo.comuna.replace(/\s*\(.*?\)\s*/g, '').trim()}`
            : `Portada VIP · ${topVipWithVideo.comuna.replace(/\s*\(.*?\)\s*/g, '').trim()}`,
          title: `${topVipWithVideo.name}, ${topVipWithVideo.age} años`,
          subtitle: topVipWithVideo.title,
          imageUrl:
            topVipWithVideo.photos[0] ||
            topVipWithVideo.thumbPhotos?.[0] ||
            SPOTLIGHT_FOUNDERS_IMAGE,
          accentImageUrl: topVipWithVideo.photos[1] || topVipWithVideo.photos[0],
          videoUrl: slide1Video,
          ctaLabel: 'Ver ficha completa',
          kind: 'listing',
          listing: topVipWithVideo,
        }
      : {
          id: 'slide-1-vip',
          eyebrow: slide1Video
            ? 'Video Hero VIP · Portada Oficial Chiloé'
            : 'Portada VIP · Convocatoria Fundadoras E-KYC',
          title: 'Inaugura la Portada VIP de RelaxChiloé',
          subtitle:
            'Visibilidad máxima en portada en movimiento, Stories 9:16, video corto de presentación y contacto directo por WhatsApp.',
          imageUrl: SPOTLIGHT_FOUNDERS_IMAGE,
          accentImageUrl: STORY_FOUNDERS_IMAGE,
          videoUrl: slide1Video,
          ctaLabel: 'Publicar Perfil E-KYC',
          kind: 'founders',
        };

    // Slide 2: Guía Oficial de Moteles y Cabañas en Chiloé
    const slide2: SpotlightSlide = {
      id: 'slide-2-motels',
      eyebrow: 'Guía Oficial B2B · Chiloé & Los Lagos',
      title: 'Moteles y Cabañas Privadas en Chiloé',
      subtitle:
        'Alojamientos discretos con estacionamiento privado en Castro, Ancud y Quellón. Espacio destacado disponible para establecimientos.',
      imageUrl: MOTEL_SUITE_IMAGE,
      accentImageUrl: HERO_BANNER_IMAGE,
      videoUrl: siteMedia.slide_2_motels?.videoUrl,
      ctaLabel: 'Ver Guía de Moteles',
      kind: 'motels',
    };

    // Slide 3: Masajes & Spa VIP
    const slide3Video = siteMedia.slide_3_masajes?.videoUrl || masajesListing?.videoUrl;
    const slide3: SpotlightSlide = {
      id: 'slide-3-masajes',
      eyebrow: 'Colección Destacada · Castro · Ancud · Quellón',
      title: 'Masajes & Spa VIP en Chiloé',
      subtitle:
        'Terapias relajantes y sensitivas en espacios privados climatizados con verificación presencial E-KYC.',
      imageUrl: masajesListing?.photos[0] || masajesImg,
      accentImageUrl: masajesListing?.photos[1] || STORY_CHILOE_VIP_IMAGE,
      videoUrl: slide3Video,
      ctaLabel: 'Explorar Masajes VIP',
      kind: 'category',
      categoryId: 'masajistas',
    };

    // Slide 4: Perfiles con Video (auto-showcases newest verified video listing or invites upload)
    const slide4Video = siteMedia.slide_4_video?.videoUrl || newestVideoListing?.videoUrl;
    const slide4: SpotlightSlide = newestVideoListing
      ? {
          id: 'slide-4-video',
          eyebrow: `Perfiles con Video · ${videoListings.length} ${
            videoListings.length === 1 ? 'clip real' : 'clips reales'
          }`,
          title: `${newestVideoListing.name}, ${newestVideoListing.age} años en Video`,
          subtitle:
            'Explora perfiles verificados E-KYC con clip real de presentación en movimiento y contacto directo.',
          imageUrl: newestVideoListing.photos[0] || creadorasImg,
          accentImageUrl: newestVideoListing.thumbPhotos?.[0] || newestVideoListing.photos[0],
          videoUrl: slide4Video,
          ctaLabel: 'Ver Perfiles con Video',
          kind: 'video_filter',
          listing: newestVideoListing,
        }
      : {
          id: 'slide-4-video',
          eyebrow: 'Nuevo Formato Cinematográfico · Video 9:16',
          title: 'Perfiles con Video Real y Verificación +18',
          subtitle:
            'Adjunta un clip de 5 a 15 segundos desde tu celular al publicar para destacar en Portada, Cinta Viva, Stories y filtro Con Video.',
          imageUrl: creadorasImg,
          accentImageUrl: SPOTLIGHT_FOUNDERS_IMAGE,
          videoUrl: slide4Video,
          ctaLabel: 'Subir Perfil con Video',
          kind: 'founders',
        };

    const applySlideOverride = (
      base: SpotlightSlide,
      slot?: { imageUrl?: string; videoUrl?: string; title?: string; subtitle?: string; linkUrl?: string }
    ): SpotlightSlide => {
      if (!slot) return base;
      return {
        ...base,
        imageUrl: slot.imageUrl || base.imageUrl,
        videoUrl: slot.videoUrl || base.videoUrl,
        title: slot.title || base.title,
        subtitle: slot.subtitle || base.subtitle,
        linkUrl: slot.linkUrl || base.linkUrl,
      };
    };

    return [
      applySlideOverride(slide1, siteMedia.slide_1_vip),
      applySlideOverride(slide2, siteMedia.slide_2_motels),
      applySlideOverride(slide3, siteMedia.slide_3_masajes),
      applySlideOverride(slide4, siteMedia.slide_4_video),
    ];
  }, [listings, siteMedia]);

  // Module B: Continuous Horizontal Gliding Showcase ("Vitrina Viva")
  const marqueeItems = useMemo(() => {
    if (listings.length > 0) {
      const ordered = [...listings]
        .sort((a, b) => {
          const aVid = a.videoUrl ? 1 : 0;
          const bVid = b.videoUrl ? 1 : 0;
          if (bVid !== aVid) return bVid - aVid;
          return Number(Boolean(b.isVIP || b.isElite)) - Number(Boolean(a.isVIP || a.isElite));
        })
        .slice(0, 10);

      return ordered.map((item) => ({
        id: item.id,
        title: `${item.name}, ${item.age}`,
        subtitle: item.comuna.replace(/\s*\(.*?\)\s*/g, '').trim(),
        badge: item.videoUrl ? '▶ VIDEO' : item.isElite ? 'ELITE' : item.isVIP ? 'VIP' : 'VERIFICADA',
        hasVideo: Boolean(item.videoUrl),
        videoUrl: item.videoUrl,
        imageUrl: item.thumbPhotos?.[0] || item.photos[0] || HERO_BANNER_IMAGE,
        listing: item as Listing | undefined,
        categoryId: undefined as CategoryType | undefined,
      }));
    }

    const slotBySection: Partial<Record<CategoryType, string | undefined>> = {
      elite: siteMedia.story_elite?.videoUrl || siteMedia.slide_1_vip?.videoUrl,
      destacadas_vip: siteMedia.story_chiloe_vip?.videoUrl,
      masajistas: siteMedia.slide_3_masajes?.videoUrl || siteMedia.story_masajes?.videoUrl,
      creadoras_contenido: siteMedia.slide_4_video?.videoUrl || siteMedia.story_video?.videoUrl,
    };

    return EXACT_RELAX_SECTIONS.slice(0, 10).map((sec, index) => {
      const slotVideo = slotBySection[sec.id];
      return {
        id: sec.id,
        title: sec.title,
        subtitle: 'Cupos Fundadoras',
        badge: slotVideo ? '▶ VIDEO' : `COL ${String(index + 1).padStart(2, '0')}`,
        hasVideo: Boolean(slotVideo),
        videoUrl: slotVideo,
        imageUrl: sec.avatarUrl || HERO_BANNER_IMAGE,
        listing: undefined as Listing | undefined,
        categoryId: sec.id as CategoryType | undefined,
      };
    });
  }, [listings, siteMedia]);

  useEffect(() => {
    setCurrentIdx(0);
  }, [slides.length]);

  // Auto-slide horizontally every 4.2s (pauses while hovered on desktop)
  useEffect(() => {
    if (isHovered || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setCurrentIdx((prev) => (prev + 1) % slides.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isHovered, slides.length]);

  const goPrev = () => setCurrentIdx((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
  const goNext = () => setCurrentIdx((prev) => (prev + 1) % slides.length);

  const handleSlideAction = (slide: SpotlightSlide) => {
    if (slide.linkUrl) {
      if (slide.linkUrl.startsWith('/') && !slide.linkUrl.startsWith('//')) {
        try {
          window.history.pushState({}, '', slide.linkUrl);
          window.dispatchEvent(new PopStateEvent('popstate'));
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        } catch {
          // Fall through to default action
        }
      }
    }
    if (slide.kind === 'listing' && slide.listing) {
      onSelectListing(slide.listing);
    } else if (slide.kind === 'motels') {
      onOpenMotels();
    } else if (slide.kind === 'category' && slide.categoryId && onSelectCategory) {
      onSelectCategory(slide.categoryId);
    } else if (slide.kind === 'video_filter') {
      if (onFilterWithVideo) {
        onFilterWithVideo();
      } else if (slide.listing) {
        onSelectListing(slide.listing);
      } else {
        onOpenPublish();
      }
    } else {
      onOpenPublish();
    }
  };

  return (
    <section
      aria-label="Vitrina Spotlight VIP en Movimiento"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3.5 sm:pt-4 space-y-3"
    >
      {/* ================================================================= */}
      {/* MODULE A: PANORAMIC SLIDING HERO CAROUSEL (4 SLIDES · 4.2s)       */}
      {/* ================================================================= */}
      <div
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/40 bg-[#131115] shadow-[0_18px_50px_rgba(0,0,0,0.65)]"
      >
        {/* Sliding Horizontal Track */}
        <div
          className="flex transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ transform: `translate3d(-${currentIdx * 100}%, 0, 0)` }}
        >
          {slides.map((slide, idx) => {
            const hasPlayableVideo = Boolean(slide.videoUrl && !failedVideos[slide.videoUrl]);
            const isActiveSlide = idx === currentIdx;

            return (
              <div
                key={slide.id}
                className="relative w-full shrink-0 min-h-[225px] sm:min-h-[286px] flex items-end overflow-hidden"
              >
                {/* Real HTML5 Video Hero OR Luminous Editorial Photo with Ken Burns */}
                {hasPlayableVideo && slide.videoUrl ? (
                  <ViewportVideo
                    src={slide.videoUrl}
                    poster={slide.imageUrl}
                    muted={isMuted}
                    loop
                    active={isActiveSlide}
                    onVideoError={() => markVideoFailed(slide.videoUrl!)}
                    className="absolute inset-0 w-full h-full object-cover object-top"
                  />
                ) : (
                  <img
                    src={slide.imageUrl}
                    alt={slide.title}
                    referrerPolicy="no-referrer"
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    fetchPriority={idx === 0 ? 'high' : 'auto'}
                    className="absolute inset-0 w-full h-full object-cover object-top animate-ken-burns brightness-[0.92] contrast-[1.05]"
                  />
                )}

                {/* Balanced Scrim: Keeps Left Text Crisp & Right Media Bright */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-[#09080A]/90 via-[#09080A]/52 to-transparent pointer-events-none"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#09080A]/88 via-transparent to-[#09080A]/20 pointer-events-none"
                />

                {/* Diagonal Champagne Light Sweep */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-[#E5C668]/20 to-transparent animate-champagne-sweep"
                />

                {/* Discreet Audio Toggle (Bottom-Left) when Slide plays Real Video */}
                {hasPlayableVideo && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsMuted((prev) => !prev);
                    }}
                    aria-label={isMuted ? 'Activar audio del video' : 'Silenciar audio del video'}
                    title={isMuted ? 'Activar audio' : 'Silenciar audio'}
                    className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 z-30 w-8 h-8 rounded-full bg-[#09080A]/80 hover:bg-[#D4AF37] text-[#E5C668] hover:text-[#09080A] border border-[#D4AF37]/45 backdrop-blur-md flex items-center justify-center cursor-pointer transition-colors"
                  >
                    {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                )}

                {/* Foreground Editorial Content + Floating Luminous Portrait Accent */}
                <div
                  className={`relative z-10 w-full p-5 sm:p-8 flex items-end justify-between gap-4 ${
                    hasPlayableVideo ? 'pl-14 sm:pl-16' : ''
                  }`}
                >
                  <div className="max-w-lg space-y-2">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#09080A]/75 border border-[#D4AF37]/40 backdrop-blur-md text-[10px] sm:text-[11px] font-semibold tracking-[0.14em] uppercase text-[#E5C668]">
                      {hasPlayableVideo ? (
                        <Play className="w-3 h-3 fill-[#E5C668] shrink-0" />
                      ) : slide.kind === 'motels' ? (
                        <Bed className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                      ) : (
                        <Crown className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                      )}
                      <span>{slide.eyebrow}</span>
                      {slide.listing?.isVerified && (
                        <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                      )}
                    </div>

                    <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-[#F5F1EB] leading-[1.06] text-balance drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
                      {slide.title}
                    </h2>

                    <p className="text-xs sm:text-sm text-[#E5DFD7] line-clamp-2 leading-relaxed drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
                      {slide.subtitle}
                    </p>

                    <div className="pt-1 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSlideAction(slide)}
                        className="px-4 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors shadow-lg"
                      >
                        <span>{slide.ctaLabel}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>

                      {slide.kind === 'listing' && slide.listing && (
                        <button
                          type="button"
                          onClick={() => onWhatsAppClick(slide.listing!)}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Framed Accent Card on Desktop/Tablet */}
                  {slide.accentImageUrl && !hasPlayableVideo && (
                    <button
                      type="button"
                      onClick={() => handleSlideAction(slide)}
                      className="hidden md:block relative w-36 lg:w-44 aspect-[3/4] rounded-xl overflow-hidden border-2 border-[#D4AF37]/60 shadow-[0_14px_35px_rgba(0,0,0,0.75)] shrink-0 group cursor-pointer bg-[#09080A]"
                      aria-label={slide.title}
                    >
                      <img
                        src={slide.accentImageUrl}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        loading="eager"
                        className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent p-2 text-left">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#E5C668] flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          Spotlight
                        </span>
                      </div>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Top-Right Slide Controls & Counter */}
        {slides.length > 1 && (
          <div className="flex items-center gap-1.5 absolute top-3 right-3 sm:top-4 sm:right-4 z-20">
            <span className="px-2 py-1 rounded-md bg-[#09080A]/75 border border-white/15 font-mono text-[10px] text-[#E5C668] tabular-nums backdrop-blur-md">
              {String(currentIdx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Banner anterior"
              className="w-8 h-8 rounded-full bg-[#09080A]/75 hover:bg-[#D4AF37] text-[#F5F1EB] hover:text-[#09080A] border border-white/15 flex items-center justify-center cursor-pointer transition-colors backdrop-blur-md"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Banner siguiente"
              className="w-8 h-8 rounded-full bg-[#09080A]/75 hover:bg-[#D4AF37] text-[#F5F1EB] hover:text-[#09080A] border border-white/15 flex items-center justify-center cursor-pointer transition-colors backdrop-blur-md"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Live Animated Champagne Gold Progress Bar */}
        {slides.length > 1 && (
          <div className="absolute bottom-0 inset-x-0 h-[3px] bg-white/15 z-20 overflow-hidden">
            <div
              key={`${currentIdx}-${isHovered ? 'paused' : 'running'}`}
              className={`h-full bg-gradient-to-r from-[#9F1239] via-[#D4AF37] to-[#E5C668] ${
                isHovered ? 'w-full opacity-50' : 'animate-spotlight-progress'
              }`}
            />
          </div>
        )}
      </div>

      {/* ================================================================= */}
      {/* MODULE B: CONTINUOUS GLIDING RIBBON WITH LIVE MINI-VIDEOS         */}
      {/* ================================================================= */}
      <div className="relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#0D0B0F] py-2.5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-16 bg-gradient-to-r from-[#0D0B0F] to-transparent z-10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-16 bg-gradient-to-l from-[#0D0B0F] to-transparent z-10"
        />

        <div className="animate-marquee-ribbon gap-2.5 sm:gap-3 px-2">
          {[...marqueeItems, ...marqueeItems].map((item, idx) => {
            const cardHasVideo = Boolean(item.videoUrl && !failedVideos[item.videoUrl]);
            return (
              <button
                key={`${item.id}-${idx}`}
                type="button"
                onClick={() => {
                  if (item.listing) {
                    onSelectListing(item.listing);
                  } else if (item.categoryId && onSelectCategory) {
                    onSelectCategory(item.categoryId);
                  } else {
                    onOpenPublish();
                  }
                }}
                className="group relative w-[112px] sm:w-[136px] aspect-[3/4] rounded-xl overflow-hidden border border-white/12 hover:border-[#D4AF37] bg-[#131115] shrink-0 cursor-pointer text-left transition-colors"
              >
                {cardHasVideo && item.videoUrl ? (
                  <ViewportVideo
                    src={item.videoUrl}
                    poster={item.imageUrl}
                    muted
                    loop
                    active
                    onVideoError={() => markVideoFailed(item.videoUrl!)}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    loading="eager"
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                  />
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-[#09080A]/92 via-transparent to-black/15 pointer-events-none" />

                <span
                  className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase tracking-wider ${
                    cardHasVideo
                      ? 'bg-[#D4AF37] text-[#09080A] shadow'
                      : 'bg-[#09080A]/80 border border-[#D4AF37]/45 text-[#E5C668]'
                  }`}
                >
                  {cardHasVideo ? '▶ VIDEO' : item.badge}
                </span>

                <div className="absolute inset-x-0 bottom-0 p-2 leading-tight pointer-events-none">
                  <p className="text-[11px] font-semibold text-[#F5F1EB] truncate">{item.title}</p>
                  <p className="text-[10px] text-[#D4AF37] truncate">{item.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
