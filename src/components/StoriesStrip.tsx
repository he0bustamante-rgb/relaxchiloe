import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  PhoneCall,
  Play,
  ShieldCheck,
  X,
  ArrowUpRight,
  Bed,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AdminDirectStory, Listing } from '../types';
import { SiteMediaMap, subscribeDirectStories } from '../services/api';
import {
  EXACT_RELAX_SECTIONS,
  MOTEL_SUITE_IMAGE,
  STORY_CHILOE_VIP_IMAGE,
  STORY_FOUNDERS_IMAGE,
} from '../constants/catalogConfig';
import { isAvailableTodayActive } from '../utils/chileValidation';

interface StoriesStripProps {
  listings: Listing[];
  siteMedia?: SiteMediaMap;
  onSelectListing: (listing: Listing) => void;
  onWhatsAppClick: (listing: Listing) => void;
  onOpenPublish: () => void;
  onOpenMotels: () => void;
}

interface StoryItem {
  id: string;
  label: string;
  sublabel: string;
  headline: string;
  description: string;
  imageUrl: string;
  videoUrl?: string;
  isVerified?: boolean;
  hasVideo: boolean;
  kind: 'listing' | 'editorial_publish' | 'editorial_vip' | 'editorial_motels';
  listing?: Listing;
}

const PHOTO_STORY_DURATION_MS = 6000;
const MAX_VIDEO_STORY_SECONDS = 15;

export const StoriesStrip: React.FC<StoriesStripProps> = ({
  listings,
  siteMedia = {},
  onSelectListing,
  onWhatsAppClick,
  onOpenPublish,
  onOpenMotels,
}) => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [failedVideos, setFailedVideos] = useState<Record<string, boolean>>({});
  const [directStories, setDirectStories] = useState<AdminDirectStory[]>([]);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const unsub = subscribeDirectStories(setDirectStories);
    return () => unsub();
  }, []);

  const stories: StoryItem[] = useMemo(() => {
    const mappedDirectStories: StoryItem[] = directStories.map((ds) => {
      const linkedListing = ds.listingId
        ? listings.find((l) => l.id === ds.listingId)
        : undefined;
      return {
        id: ds.id,
        label: ds.label,
        sublabel: linkedListing
          ? `${linkedListing.age} años · ${linkedListing.comuna.replace(/\s*\(.*?\)\s*/g, '').trim()}`
          : 'Destacado Chiloé',
        headline: ds.label,
        description: ds.caption,
        imageUrl:
          ds.imageUrl ||
          linkedListing?.thumbPhotos?.[0] ||
          linkedListing?.photos[0] ||
          STORY_CHILOE_VIP_IMAGE,
        videoUrl: ds.videoUrl,
        isVerified: linkedListing ? linkedListing.isVerified : true,
        hasVideo: Boolean(ds.videoUrl),
        kind: linkedListing ? 'listing' : 'editorial_vip',
        listing: linkedListing,
      };
    });

    if (listings.length === 0) {
      const foundersVid = siteMedia.story_founders?.videoUrl;
      const chiloeVid = siteMedia.story_chiloe_vip?.videoUrl;
      const motelsVid = siteMedia.story_motels?.videoUrl || siteMedia.slide_2_motels?.videoUrl;
      const eliteVid = siteMedia.story_elite?.videoUrl || siteMedia.slide_1_vip?.videoUrl;
      const masajesVid = siteMedia.story_masajes?.videoUrl || siteMedia.slide_3_masajes?.videoUrl;
      const promoVid = siteMedia.story_video?.videoUrl || siteMedia.slide_4_video?.videoUrl;

      const editorialBase: StoryItem[] = [
        {
          id: 'editorial-fundadoras',
          label: 'Fundadoras',
          sublabel: 'E-KYC Oficial',
          headline: 'Convocatoria Fundadoras E-KYC',
          description:
            'Inaugura RelaxChiloé con verificación de identidad real, prioridad en portada VIP y contacto directo por WhatsApp.',
          imageUrl: STORY_FOUNDERS_IMAGE,
          videoUrl: foundersVid,
          hasVideo: Boolean(foundersVid),
          kind: 'editorial_publish',
        },
        {
          id: 'editorial-chiloe-vip',
          label: 'Chiloé VIP',
          sublabel: 'Castro · Ancud · Quellón',
          headline: 'Directorio Privado del Archipiélago',
          description:
            'Fotografía editorial real sin metadatos EXIF/GPS, discreción garantizada y perfiles verificados mayores de 18 años.',
          imageUrl: STORY_CHILOE_VIP_IMAGE,
          videoUrl: chiloeVid,
          hasVideo: Boolean(chiloeVid),
          kind: 'editorial_vip',
        },
        {
          id: 'editorial-moteles',
          label: 'Guía Moteles',
          sublabel: 'Cabañas & Suites',
          headline: 'Moteles y Cabañas Privadas en Chiloé',
          description:
            'Explora alojamientos discretos autorizados con estacionamiento privado en Castro, Ancud, Dalcahue y Quellón.',
          imageUrl: MOTEL_SUITE_IMAGE,
          videoUrl: motelsVid,
          hasVideo: Boolean(motelsVid),
          kind: 'editorial_motels',
        },
        {
          id: 'editorial-elite',
          label: 'Elite VIP',
          sublabel: 'Selección Oficial',
          headline: 'Colección Elite Chiloé',
          description:
            'Estándar editorial de lujo nocturno con validación presencial E-KYC y galería en alta definición.',
          imageUrl:
            EXACT_RELAX_SECTIONS.find((s) => s.id === 'elite')?.avatarUrl || STORY_FOUNDERS_IMAGE,
          videoUrl: eliteVid,
          hasVideo: Boolean(eliteVid),
          kind: 'editorial_publish',
        },
        {
          id: 'editorial-masajes',
          label: 'Masajes',
          sublabel: 'Bienestar VIP',
          headline: 'Masajistas y Terapias Sensitivas',
          description:
            'Espacios climatizados y atención discreta en hoteles o cabañas privadas a lo largo de la Isla Grande.',
          imageUrl:
            EXACT_RELAX_SECTIONS.find((s) => s.id === 'masajistas')?.avatarUrl ||
            STORY_CHILOE_VIP_IMAGE,
          videoUrl: masajesVid,
          hasVideo: Boolean(masajesVid),
          kind: 'editorial_publish',
        },
        {
          id: 'editorial-video',
          label: 'Con Video',
          sublabel: 'Clips 9:16',
          headline: 'Presentación en Video Corto',
          description:
            'Adjunta un clip de 5 a 15 segundos desde tu celular al publicar tu perfil para activar vista previa animada y aparecer aquí en Stories.',
          imageUrl:
            EXACT_RELAX_SECTIONS.find((s) => s.id === 'creadoras_contenido')?.avatarUrl ||
            STORY_FOUNDERS_IMAGE,
          videoUrl: promoVid,
          hasVideo: Boolean(promoVid),
          kind: 'editorial_publish',
        },
      ];
      return [...mappedDirectStories, ...editorialBase];
    }

    // Prioritize profiles with video, then VIP/Elite, then Available Today (1 unique story per profile)
    const prioritized = [...listings]
      .sort((a, b) => {
        const aVid = a.videoUrl ? 1 : 0;
        const bVid = b.videoUrl ? 1 : 0;
        if (bVid !== aVid) return bVid - aVid;
        const aVip = a.isElite || a.isVIP ? 1 : 0;
        const bVip = b.isElite || b.isVIP ? 1 : 0;
        if (bVip !== aVip) return bVip - aVip;
        const aToday = isAvailableTodayActive(a.availableTodayUntil) ? 1 : 0;
        const bToday = isAvailableTodayActive(b.availableTodayUntil) ? 1 : 0;
        return bToday - aToday;
      })
      .slice(0, 12);

    const profileStories: StoryItem[] = prioritized.map((item) => {
      const shortComuna = item.comuna.replace(/\s*\(.*?\)\s*/g, '').trim();
      return {
        id: `story-${item.id}`,
        label: item.name,
        sublabel: `${item.age} años · ${shortComuna}`,
        headline: item.title,
        description: item.description,
        imageUrl: item.thumbPhotos?.[0] || item.photos[0] || STORY_CHILOE_VIP_IMAGE,
        videoUrl: item.videoUrl,
        isVerified: item.isVerified,
        hasVideo: Boolean(item.videoUrl),
        kind: 'listing',
        listing: item,
      };
    });

    const motelsVid = siteMedia.story_motels?.videoUrl || siteMedia.slide_2_motels?.videoUrl;

    return [
      ...mappedDirectStories,
      ...profileStories,
      {
        id: 'editorial-moteles',
        label: 'Moteles',
        sublabel: 'Guía Chiloé',
        headline: 'Guía de Moteles y Cabañas Privadas',
        description:
          'Establecimientos autorizados con máxima discreción en Castro, Ancud, Quellón y alrededores.',
        imageUrl: MOTEL_SUITE_IMAGE,
        videoUrl: motelsVid,
        hasVideo: Boolean(motelsVid),
        kind: 'editorial_motels',
      },
    ];
  }, [listings, siteMedia, directStories]);

  const activeStory = activeIndex !== null ? stories[activeIndex] : null;
  const activeHasPlayableVideo = Boolean(
    activeStory?.videoUrl && !failedVideos[activeStory.videoUrl]
  );

  const closeViewer = useCallback(() => {
    setActiveIndex(null);
    setIsPaused(false);
    setIsMuted(true);
    setProgress(0);
  }, []);

  const goNext = useCallback(() => {
    setProgress(0);
    setActiveIndex((prev) => {
      if (prev === null) return null;
      if (prev + 1 >= stories.length) return null;
      return prev + 1;
    });
  }, [stories.length]);

  const goPrev = useCallback(() => {
    setProgress(0);
    setActiveIndex((prev) => {
      if (prev === null) return null;
      return prev > 0 ? prev - 1 : 0;
    });
  }, []);

  // Photo auto-advance timer (6s) — disabled when active Story is driven by real video playback
  useEffect(() => {
    if (activeIndex === null || isPaused || activeHasPlayableVideo) return;
    const stepMs = 50;
    const increment = (stepMs / PHOTO_STORY_DURATION_MS) * 100;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev + increment >= 100) {
          goNext();
          return 0;
        }
        return prev + increment;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [activeIndex, isPaused, activeHasPlayableVideo, goNext]);

  // Sync hold-to-pause & mute state directly onto the active <video> element
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !activeHasPlayableVideo) return;
    vid.muted = isMuted;
    if (isPaused) {
      vid.pause();
    } else {
      vid.play().catch(() => {
        // Silent autoplay safeguard
      });
    }
  }, [isPaused, isMuted, activeHasPlayableVideo, activeIndex]);

  // Body scroll lock + keyboard navigation when viewer is open
  useEffect(() => {
    if (activeIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeViewer();
      else if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrev();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeIndex, closeViewer, goNext, goPrev]);

  const handleVideoTimeUpdate = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const vid = e.currentTarget;
    if (!vid.duration || Number.isNaN(vid.duration)) return;
    const effectiveMax = Math.min(vid.duration, MAX_VIDEO_STORY_SECONDS);
    if (vid.currentTime >= effectiveMax) {
      goNext();
      return;
    }
    setProgress(Math.min(100, (vid.currentTime / effectiveMax) * 100));
  };

  return (
    <>
      {/* Horizontal Stories Strip */}
      <div className="border-b border-white/[0.06] bg-[#0B090D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-3.5 sm:gap-4 overflow-x-auto scrollbar-none">
          <div className="hidden sm:flex flex-col justify-center pr-3 border-r border-white/[0.08] shrink-0">
            <span className="font-editorial text-base font-semibold text-[#F5F1EB] leading-none">
              Stories
            </span>
            <span className="text-[10px] tracking-[0.14em] uppercase text-[#D4AF37] mt-1">
              Chiloé 9:16
            </span>
          </div>

          {stories.map((story, idx) => (
            <button
              key={story.id}
              type="button"
              onClick={() => {
                setProgress(0);
                setIsPaused(false);
                setActiveIndex(idx);
              }}
              className="group flex flex-col items-center gap-1.5 shrink-0 w-[68px] sm:w-[78px] cursor-pointer focus-visible:outline-none"
            >
              <div className="relative p-[2px] rounded-full bg-gradient-to-tr from-[#9F1239] via-[#D4AF37] to-[#E5C668] group-hover:scale-[1.04] transition-transform duration-200">
                <div className="w-[60px] h-[60px] sm:w-[68px] sm:h-[68px] rounded-full p-[2px] bg-[#09080A] overflow-hidden">
                  <img
                    src={story.imageUrl}
                    alt={story.label}
                    referrerPolicy="no-referrer"
                    loading={idx < 4 ? 'eager' : 'lazy'}
                    fetchPriority={idx < 4 ? 'high' : 'auto'}
                    className="w-full h-full rounded-full object-cover object-top"
                  />
                </div>
                {story.hasVideo && (
                  <span
                    aria-label="Incluye video"
                    className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#09080A] border border-[#D4AF37]/80 flex items-center justify-center text-[#E5C668]"
                  >
                    <Play className="w-2.5 h-2.5 fill-[#E5C668] ml-0.5" />
                  </span>
                )}
              </div>
              <span className="text-[11px] text-[#E5DFD7] group-hover:text-[#E5C668] transition-colors truncate w-full text-center font-medium">
                {story.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Fullscreen 9:16 Vertical Story Viewer */}
      {activeStory && activeIndex !== null && (
        <div
          onClick={closeViewer}
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex items-center justify-center sm:p-4"
        >
          {/* Desktop Prev Button */}
          {activeIndex > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goPrev();
              }}
              aria-label="Story anterior"
              className="hidden sm:flex items-center justify-center w-11 h-11 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-white border border-white/10 mr-4 cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}

          {/* 9:16 Stage */}
          <div
            onClick={(e) => e.stopPropagation()}
            onPointerDown={() => setIsPaused(true)}
            onPointerUp={() => setIsPaused(false)}
            onPointerLeave={() => setIsPaused(false)}
            onPointerCancel={() => setIsPaused(false)}
            className="relative w-full h-full sm:w-[400px] sm:h-[88vh] sm:max-h-[760px] sm:rounded-2xl overflow-hidden bg-[#09080A] sm:border sm:border-white/[0.12] shadow-2xl select-none"
          >
            {/* Background Video (synced to progress bar) or Ken Burns Photo */}
            {activeHasPlayableVideo && activeStory.videoUrl ? (
              <video
                ref={videoRef}
                key={activeStory.id}
                src={activeStory.videoUrl}
                poster={activeStory.imageUrl}
                autoPlay
                muted={isMuted}
                playsInline
                preload="metadata"
                onTimeUpdate={handleVideoTimeUpdate}
                onEnded={goNext}
                onError={() =>
                  setFailedVideos((prev) => ({ ...prev, [activeStory.videoUrl!]: true }))
                }
                className="absolute inset-0 w-full h-full object-cover object-top"
              />
            ) : (
              <img
                key={activeStory.id}
                src={activeStory.imageUrl}
                alt={activeStory.headline}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-top animate-ken-burns"
              />
            )}

            {/* Top & Bottom Editorial Scrims */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-[#09080A]/80 via-transparent to-[#09080A]/95 pointer-events-none"
            />

            {/* Segmented Champagne Gold Progress Bars */}
            <div className="absolute top-3 inset-x-3 z-30 flex items-center gap-1.5">
              {stories.map((s, idx) => {
                const widthPct =
                  idx < activeIndex ? 100 : idx === activeIndex ? progress : 0;
                return (
                  <div
                    key={s.id}
                    className="h-[2.5px] flex-1 rounded-full bg-white/25 overflow-hidden"
                  >
                    <div
                      className="h-full bg-gradient-to-r from-[#D4AF37] to-[#E5C668] transition-[width] duration-75 ease-linear"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                );
              })}
            </div>

            {/* Header Info + Audio Toggle + Close */}
            <div className="absolute top-7 inset-x-4 z-30 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={activeStory.imageUrl}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-full object-cover object-top border border-[#D4AF37]/60 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-[#F5F1EB] truncate">
                      {activeStory.label}
                    </span>
                    {activeStory.isVerified && (
                      <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] text-[#D6CFC6] truncate">{activeStory.sublabel}</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {activeHasPlayableVideo && (
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsMuted((prev) => !prev);
                    }}
                    aria-label={isMuted ? 'Activar audio' : 'Silenciar audio'}
                    className="w-9 h-9 rounded-full bg-[#09080A]/70 hover:bg-[#D4AF37] border border-white/15 text-[#E5C668] hover:text-[#09080A] flex items-center justify-center cursor-pointer transition-colors"
                  >
                    {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                )}

                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={closeViewer}
                  aria-label="Cerrar Story"
                  className="w-9 h-9 rounded-full bg-[#09080A]/65 hover:bg-[#09080A] border border-white/15 text-white flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Touch Navigation Tap Zones (Left / Right) */}
            <button
              type="button"
              onClick={goPrev}
              aria-label="Anterior"
              className="absolute inset-y-20 left-0 w-1/3 z-20 cursor-pointer focus:outline-none"
            />
            <button
              type="button"
              onClick={goNext}
              aria-label="Siguiente"
              className="absolute inset-y-20 right-0 w-1/3 z-20 cursor-pointer focus:outline-none"
            />

            {/* Bottom Content & Direct CTAs */}
            <div className="absolute bottom-0 inset-x-0 z-30 p-5 pb-7 sm:pb-6 space-y-4">
              <div className="space-y-1.5">
                <h3 className="font-editorial text-2xl sm:text-[26px] font-semibold text-[#F5F1EB] leading-tight">
                  {activeStory.headline}
                </h3>
                <p className="text-xs text-[#D6CFC6] line-clamp-3 leading-relaxed">
                  {activeStory.description}
                </p>
              </div>

              {activeStory.kind === 'listing' && activeStory.listing ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => {
                      const target = activeStory.listing!;
                      closeViewer();
                      onSelectListing(target);
                    }}
                    className="py-2.5 px-4 rounded-xl bg-white/[0.1] hover:bg-white/[0.18] backdrop-blur-md border border-white/15 text-[#F5F1EB] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <span>Ver Perfil</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => {
                      const target = activeStory.listing!;
                      closeViewer();
                      onWhatsAppClick(target);
                    }}
                    className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </button>
                </div>
              ) : activeStory.kind === 'editorial_motels' ? (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => {
                    closeViewer();
                    onOpenMotels();
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Bed className="w-4 h-4" />
                  <span>Explorar Guía de Moteles</span>
                </button>
              ) : (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => {
                    closeViewer();
                    onOpenPublish();
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Publicar Perfil con E-KYC</span>
                </button>
              )}
            </div>
          </div>

          {/* Desktop Next Button */}
          {activeIndex + 1 < stories.length && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goNext();
              }}
              aria-label="Siguiente Story"
              className="hidden sm:flex items-center justify-center w-11 h-11 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-white border border-white/10 ml-4 cursor-pointer transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
        </div>
      )}
    </>
  );
};
