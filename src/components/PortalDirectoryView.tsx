import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search,
  ShieldCheck,
  Heart,
  ArrowLeft,
  ChevronRight,
  ChevronDown,
  Scale,
  X,
  ArrowUp,
  Clock,
  MapPin,
  Flag,
  SlidersHorizontal,
  Bed,
  Sparkles,
  Video,
  Crown,
  Star,
} from 'lucide-react';
import { CategoryType, Listing } from '../types';
import { SiteMediaMap } from '../services/api';
import {
  CHILE_REGIONS,
  EXACT_RELAX_SECTIONS,
  HERO_BANNER_IMAGE,
} from '../constants/catalogConfig';
import { isAvailableTodayActive } from '../utils/chileValidation';
import {
  CHILOE_COMMUNE_ROUTES,
  CITIES_SEO_CONFIG,
  getCategoryPath,
  getCityByComunaValue,
  getCityBySlug,
  getCommuneByComunaValue,
  getCommuneBySlug,
  isPlainLeftClick,
  matchesCityListing,
} from '../utils/seoRoutes';
import { ListingCard } from './ListingCard';
import { RelaxChileSectionsMenu } from './RelaxChileSectionsMenu';
import { ReportModal } from './ReportModal';
import { PWAInstallButton } from './PWAInstallButton';
import { StoriesStrip } from './StoriesStrip';
import { SpotlightBanner } from './SpotlightBanner';

interface PortalDirectoryViewProps {
  listings: Listing[];
  siteMedia?: SiteMediaMap;
  selectedRegion: string;
  setSelectedRegion: (reg: string) => void;
  routeComunaSlug?: string | null;
  routeCitySlug?: string | null;
  routeCategory?: CategoryType | null;
  onNavigateCommune?: (slug: string | null) => void;
  onNavigateCity?: (slug: string | null) => void;
  onNavigateCategory?: (cat: CategoryType | null) => void;
  onNavigateMotelsCity?: (slug: string | null) => void;
  onSelectListing: (listing: Listing) => void;
  onWhatsAppClick: (listing: Listing) => void;
  onOpenPublish: () => void;
  onOpenForum: () => void;
  onOpenStories: () => void;
  onOpenMotels: () => void;
  favorites?: string[];
  onToggleFavorite?: (id: string) => void;
  onOpenDeployGuide?: () => void;
}

const PAGE_SIZE = 15;

export const PortalDirectoryView: React.FC<PortalDirectoryViewProps> = ({
  listings,
  siteMedia = {},
  selectedRegion,
  setSelectedRegion,
  routeComunaSlug = null,
  routeCitySlug = null,
  routeCategory = null,
  onNavigateCommune,
  onNavigateCity,
  onNavigateCategory,
  onNavigateMotelsCity,
  onSelectListing,
  onWhatsAppClick,
  onOpenPublish,
  onOpenForum,
  onOpenStories,
  onOpenMotels,
  favorites = [],
  onToggleFavorite,
}) => {
  const gallerySectionRef = useRef<HTMLDivElement | null>(null);
  const [activeView, setActiveView] = useState<'discover' | 'section' | 'categories'>(() =>
    routeCategory && routeCategory !== 'todos' ? 'section' : 'discover'
  );
  const [selectedCategory, setSelectedCategory] = useState<CategoryType | 'todas'>(() =>
    routeCategory && routeCategory !== 'todos' ? routeCategory : 'todas'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedComuna, setSelectedComuna] = useState(() => {
    const initialCommune = getCommuneBySlug(routeComunaSlug);
    return initialCommune ? initialCommune.regionComuna : 'all';
  });
  const [modalityFilter, setModalityFilter] = useState<'all' | 'place' | 'delivery'>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'recent' | 'price_asc' | 'price_desc'>('featured');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [onlyAvailableToday, setOnlyAvailableToday] = useState(false);
  const [onlyWithVideo, setOnlyWithVideo] = useState(false);
  const [onlyNew, setOnlyNew] = useState(false);
  const [onlyVip, setOnlyVip] = useState(false);
  const [onlyElite, setOnlyElite] = useState(false);
  const [onlyTop, setOnlyTop] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [isLegalModalOpen, setIsLegalModalOpen] = useState(false);
  const [isGeneralReportOpen, setIsGeneralReportOpen] = useState(false);

  const activeCity = useMemo(() => getCityBySlug(routeCitySlug), [routeCitySlug]);
  const hasLiveProfiles = listings.length > 0;

  // Escape dismissal for LegalModal
  useEffect(() => {
    if (!isLegalModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsLegalModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isLegalModalOpen]);

  // Reset pagination when filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    selectedCategory,
    selectedRegion,
    selectedComuna,
    modalityFilter,
    sortBy,
    onlyVerified,
    onlyAvailableToday,
    onlyWithVideo,
    onlyNew,
    onlyVip,
    onlyElite,
    onlyTop,
    onlyFavorites,
    searchQuery,
  ]);

  const availableComunas = useMemo(() => {
    if (selectedRegion === 'all') {
      return Array.from(new Set(CHILE_REGIONS.flatMap((r) => r.comunas)));
    }
    const regionObj = CHILE_REGIONS.find((r) => r.id === selectedRegion);
    return regionObj ? regionObj.comunas : [];
  }, [selectedRegion]);

  const currentSectionData = useMemo(() => {
    return EXACT_RELAX_SECTIONS.find((s) => s.id === selectedCategory) || EXACT_RELAX_SECTIONS[0];
  }, [selectedCategory]);

  const availableTodayCount = useMemo(
    () => listings.filter((item) => isAvailableTodayActive(item.availableTodayUntil)).length,
    [listings]
  );

  const withVideoCount = useMemo(
    () => listings.filter((item) => Boolean(item.videoUrl)).length,
    [listings]
  );

  // Sync URL route params (/chiloe/:comunaSlug, /:citySlug & /categoria/:slug) with local filter state
  useEffect(() => {
    const commune = getCommuneBySlug(routeComunaSlug);
    const city = getCityBySlug(routeCitySlug);
    if (commune) {
      setSelectedRegion('chiloe');
      setSelectedComuna(commune.regionComuna);
      setSelectedCategory('todas');
      setActiveView('discover');
    } else if (city) {
      setSelectedRegion(city.regionId);
      setSelectedComuna('all');
      setSelectedCategory('todas');
      setActiveView('discover');
      setOpenFaqIndex(0);
    } else if (!routeCategory) {
      setSelectedComuna('all');
    }
  }, [routeComunaSlug, routeCitySlug, routeCategory, setSelectedRegion]);

  useEffect(() => {
    if (routeCategory && routeCategory !== 'todos') {
      setSelectedCategory(routeCategory);
      setActiveView('section');
    } else if (!routeComunaSlug && !routeCitySlug) {
      setSelectedCategory('todas');
      setActiveView('discover');
    }
  }, [routeCategory, routeComunaSlug, routeCitySlug]);

  const activeCommuneRoute = useMemo(() => {
    if (activeCity) return null;
    return getCommuneBySlug(routeComunaSlug) || getCommuneByComunaValue(selectedComuna);
  }, [activeCity, routeComunaSlug, selectedComuna]);

  const chiloeCommuneCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    CHILOE_COMMUNE_ROUTES.forEach((c) => {
      counts[c.label] = listings.filter((item) =>
        item.comuna.toLowerCase().includes(c.match)
      ).length;
    });
    return counts;
  }, [listings]);

  const filterListings = (list: Listing[], catId?: CategoryType | 'todas') => {
    return list.filter((item) => {
      if (catId && catId !== 'todas' && catId !== 'todos') {
        if (catId === 'elite' && !item.isElite && item.tier !== 'elite' && item.category !== 'elite') {
          return false;
        }
        if (
          catId === 'destacadas_vip' &&
          item.category !== 'destacadas_vip' &&
          item.tier !== 'vip' &&
          !item.isVIP
        ) {
          return false;
        }
        if (
          catId === 'destacadas_top' &&
          item.category !== 'destacadas_top' &&
          item.tier !== 'top' &&
          !item.isTop
        ) {
          return false;
        }
        if (
          catId !== 'elite' &&
          catId !== 'destacadas_vip' &&
          catId !== 'destacadas_top' &&
          item.category !== catId
        ) {
          return false;
        }
      }
      if (activeCity) {
        if (!matchesCityListing(item, activeCity)) return false;
      } else if (selectedRegion !== 'all' && item.region !== selectedRegion) {
        return false;
      }
      if (selectedComuna !== 'all') {
        const target = selectedComuna.toLowerCase();
        const itemComuna = item.comuna.toLowerCase();
        if (itemComuna !== target && !itemComuna.includes(target.split(' ')[0])) {
          return false;
        }
      }
      if (modalityFilter === 'place' && !item.includesPlace) return false;
      if (modalityFilter === 'delivery' && !item.doesHomeDelivery) return false;
      if (onlyVerified && !item.isVerified) return false;
      if (onlyAvailableToday && !isAvailableTodayActive(item.availableTodayUntil)) return false;
      if (onlyWithVideo && !item.videoUrl) return false;
      if (onlyNew) {
        const publishedMs = item.publishedAt ? Date.parse(item.publishedAt) : 0;
        const fourteenDaysMs = 14 * 24 * 60 * 60 * 1000;
        if (!publishedMs || Date.now() - publishedMs > fourteenDaysMs) return false;
      }
      if (onlyVip && !item.isVIP && item.tier !== 'vip' && item.category !== 'destacadas_vip') {
        return false;
      }
      if (onlyElite && !item.isElite && item.tier !== 'elite' && item.category !== 'elite') {
        return false;
      }
      if (onlyTop && !item.isTop && item.tier !== 'top' && item.category !== 'destacadas_top') {
        return false;
      }
      if (onlyFavorites && !favorites.includes(item.id)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = item.name.toLowerCase().includes(q);
        const matchesTitle = item.title.toLowerCase().includes(q);
        const matchesComuna = item.comuna.toLowerCase().includes(q);
        const matchesServices = item.services.some((s) => s.toLowerCase().includes(q));
        const matchesTags = (item.tags || []).some((t) => t.toLowerCase().includes(q));
        if (!matchesName && !matchesTitle && !matchesComuna && !matchesServices && !matchesTags) {
          return false;
        }
      }
      return true;
    });
  };

  const visibleListings = useMemo(() => {
    const filtered = filterListings(listings, selectedCategory);
    return [...filtered].sort((a, b) => {
      if (sortBy === 'price_asc') return (a.hourlyRateCLP || 0) - (b.hourlyRateCLP || 0);
      if (sortBy === 'price_desc') return (b.hourlyRateCLP || 0) - (a.hourlyRateCLP || 0);
      if (sortBy === 'recent' || onlyNew) {
        return (
          (b.publishedAt || '').localeCompare(a.publishedAt || '') ||
          (b.bumpedAt || 0) - (a.bumpedAt || 0)
        );
      }
      const aAvail = isAvailableTodayActive(a.availableTodayUntil) ? 1 : 0;
      const bAvail = isAvailableTodayActive(b.availableTodayUntil) ? 1 : 0;
      if (bAvail !== aAvail) return bAvail - aAvail;
      if (Boolean(b.isVIP) !== Boolean(a.isVIP)) return b.isVIP ? 1 : -1;
      if (Boolean(b.isTop) !== Boolean(a.isTop)) return b.isTop ? 1 : -1;
      return (b.bumpedAt || b.viewsCount || 0) - (a.bumpedAt || a.viewsCount || 0);
    });
  }, [
    listings,
    activeCity,
    selectedCategory,
    selectedRegion,
    selectedComuna,
    modalityFilter,
    sortBy,
    onlyVerified,
    onlyAvailableToday,
    onlyWithVideo,
    onlyNew,
    onlyVip,
    onlyElite,
    onlyTop,
    onlyFavorites,
    searchQuery,
    favorites,
  ]);

  const paginatedListings = useMemo(
    () => visibleListings.slice(0, visibleCount),
    [visibleListings, visibleCount]
  );

  const handleSelectSectionFromGallery = (sectionId: CategoryType) => {
    setSelectedCategory(sectionId);
    setActiveView('section');
    if (onNavigateCategory) {
      onNavigateCategory(sectionId);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleQuickCommuneToggle = (communeSlug: string, communeLabel: string) => {
    const isSame = selectedComuna.toLowerCase().startsWith(communeLabel.toLowerCase());
    if (isSame) {
      setSelectedComuna('all');
      onNavigateCommune?.(null);
    } else {
      setSelectedRegion('chiloe');
      const exactMatch = CHILE_REGIONS[0].comunas.find((c) =>
        c.toLowerCase().startsWith(communeLabel.toLowerCase())
      );
      setSelectedComuna(exactMatch || communeLabel);
      setSelectedCategory('todas');
      setActiveView('discover');
      onNavigateCommune?.(communeSlug);
    }
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedComuna('all');
    setSelectedRegion('all');
    setSelectedCategory('todas');
    setModalityFilter('all');
    setSortBy('featured');
    setOnlyVerified(false);
    setOnlyAvailableToday(false);
    setOnlyWithVideo(false);
    setOnlyNew(false);
    setOnlyVip(false);
    setOnlyElite(false);
    setOnlyTop(false);
    setOnlyFavorites(false);
    setActiveView('discover');
    onNavigateCommune?.(null);
    onNavigateCity?.(null);
    onNavigateCategory?.(null);
  };

  const handleFilterWithVideo = () => {
    setSelectedCategory('todas');
    setActiveView('discover');
    setOnlyWithVideo(true);
    setOnlyNew(false);
    setOnlyVip(false);
    setOnlyElite(false);
    setOnlyTop(false);
    setOnlyAvailableToday(false);
    setOnlyFavorites(false);
    gallerySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="pb-24 md:pb-16">
      {/* ===================================================================== */}
      {/* SECTION 1: ULTRA-COMPACT EDITORIAL HEADER (PHOTOS VISIBLE IMMEDIATELY)*/}
      {/* ===================================================================== */}
      <section className="relative overflow-hidden border-b border-white/[0.08]">
        <div className="absolute inset-0">
          <img
            src={HERO_BANNER_IMAGE}
            alt="Salón nocturno frente al fiordo de Castro, Chiloé"
            referrerPolicy="no-referrer"
            fetchPriority="high"
            className="w-full h-full object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09080A] via-[#09080A]/85 to-[#09080A]/70" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09080A] via-transparent to-[#09080A]/50" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-3">
          {/* Dynamic Editorial H1 (city-specific on /:citySlug, commune-specific on /chiloe/:slug, category-specific on /categoria/:slug) */}
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
            <div>
              <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F5F1EB] leading-tight text-balance">
                {activeCity
                  ? activeCity.h1
                  : activeCommuneRoute
                  ? `Avisos Verificados en ${activeCommuneRoute.label}, Chiloé`
                  : activeView === 'section' && selectedCategory !== 'todas'
                  ? `${currentSectionData.title} en Chiloé`
                  : 'Discreción y encuentros reales en Chiloé'}
              </h1>
              {activeCity ? (
                <p className="text-xs text-[#D6CFC6] mt-0.5 line-clamp-1">
                  {activeCity.region} · {activeCity.comunasRelacionadas.slice(0, 4).join(', ')}
                </p>
              ) : activeCommuneRoute ? (
                <p className="text-xs text-[#D6CFC6] mt-0.5 line-clamp-1">
                  {activeCommuneRoute.summary}
                </p>
              ) : null}
            </div>
            <p className="text-[11px] sm:text-xs text-[#A69F96] whitespace-nowrap shrink-0">
              <span>
                {activeCity
                  ? `${activeCity.name} · ${activeCity.region} · +18`
                  : activeCommuneRoute
                  ? `${activeCommuneRoute.label} · Chiloé · +18`
                  : 'Chiloé · Los Lagos · +18'}
              </span>
              {hasLiveProfiles && (
                <>
                  <span aria-hidden="true" className="mx-1.5 text-white/25">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-[#E5C668]">
                    {activeCity ? visibleListings.length : listings.length} activas
                  </span>
                </>
              )}
            </p>
          </div>

          {/* Integrated Sleek Control Bar: Search + Comuna + Quick Motels Access */}
          <div className="bg-[#131115]/92 backdrop-blur-xl border border-white/[0.1] rounded-xl p-1.5 shadow-xl flex flex-col sm:flex-row items-stretch gap-1.5">
            <div className="flex-1 relative flex items-center">
              <Search className="w-4 h-4 text-[#A69F96] absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  activeCity
                    ? `Buscar en ${activeCity.name} por nombre, masaje o sector...`
                    : 'Buscar nombre, masaje, creadora o comuna...'
                }
                className="w-full bg-[#09080A]/85 border border-white/[0.08] rounded-lg pl-9 pr-3 py-2 text-xs sm:text-sm text-[#F5F1EB] placeholder-[#A69F96] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="flex items-stretch gap-1.5">
              <select
                value={selectedComuna}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setSelectedComuna(nextVal);
                  const matchedCommune = getCommuneByComunaValue(nextVal);
                  const matchedCity = matchedCommune ? null : getCityByComunaValue(nextVal);
                  if (matchedCommune) {
                    onNavigateCommune?.(matchedCommune.slug);
                  } else if (matchedCity && (!activeCity || activeCity.slug !== matchedCity.slug)) {
                    onNavigateCity?.(matchedCity.slug);
                  } else if (nextVal === 'all' && !activeCity) {
                    onNavigateCommune?.(null);
                  }
                }}
                aria-label="Seleccionar comuna"
                className="flex-1 sm:w-44 bg-[#09080A]/85 border border-white/[0.08] rounded-lg px-3 py-2 text-xs text-[#F5F1EB] focus:outline-none focus:border-[#D4AF37] cursor-pointer"
              >
                <option value="all">
                  {activeCity ? `Todo ${activeCity.name}` : 'Todas las comunas'}
                </option>
                {availableComunas.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <a
                href={activeCity ? `/moteles/${activeCity.slug}` : '/moteles'}
                onClick={(e) => {
                  if (isPlainLeftClick(e)) {
                    e.preventDefault();
                    if (activeCity && onNavigateMotelsCity) {
                      onNavigateMotelsCity(activeCity.slug);
                    } else {
                      onOpenMotels();
                    }
                  }
                }}
                className="px-3.5 py-2 rounded-lg bg-[#1A171D] hover:bg-[#D4AF37]/15 border border-[#D4AF37]/35 text-[#E5C668] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Bed className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{activeCity ? `Moteles ${activeCity.name}` : 'Moteles'}</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* STORIES CHILOÉ 9:16 (IMMEDIATELY BELOW COMPACT HEADER)                */}
      {/* ===================================================================== */}
      <StoriesStrip
        listings={listings}
        siteMedia={siteMedia}
        onSelectListing={onSelectListing}
        onWhatsAppClick={onWhatsAppClick}
        onOpenPublish={onOpenPublish}
        onOpenMotels={onOpenMotels}
      />

      {/* ===================================================================== */}
      {/* CINEMATIC SPOTLIGHT VIP CAROUSEL (IMMEDIATELY BELOW STORIES)          */}
      {/* ===================================================================== */}
      <SpotlightBanner
        listings={listings}
        siteMedia={siteMedia}
        onSelectListing={onSelectListing}
        onWhatsAppClick={onWhatsAppClick}
        onOpenPublish={onOpenPublish}
        onOpenMotels={onOpenMotels}
        onSelectCategory={handleSelectSectionFromGallery}
        onFilterWithVideo={handleFilterWithVideo}
      />

      {/* ===================================================================== */}
      {/* CHILOÉ 9-COMMUNE QUICK GEOGRAPHIC BAR WITH CRAWLABLE SEO LINKS        */}
      {/* ===================================================================== */}
      <nav aria-label="Comunas de Chiloé" className="border-b border-white/[0.06] bg-[#0D0B0F]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          <span className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.14em] text-[#D4AF37] font-semibold shrink-0 pr-2 border-r border-white/[0.08]">
            <MapPin className="w-3.5 h-3.5" />
            <span>Chiloé</span>
          </span>
          {CHILOE_COMMUNE_ROUTES.map((c) => {
            const count = chiloeCommuneCounts[c.label] || 0;
            const isSelected = selectedComuna.toLowerCase().startsWith(c.label.toLowerCase());
            return (
              <a
                key={c.slug}
                href={`/chiloe/${c.slug}`}
                aria-current={isSelected ? 'page' : undefined}
                onClick={(e) => {
                  if (isPlainLeftClick(e)) {
                    e.preventDefault();
                    handleQuickCommuneToggle(c.slug, c.label);
                  }
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer border flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-[#D4AF37]/20 border-[#D4AF37]/60 text-[#E5C668] font-semibold'
                    : 'bg-[#131115] border-white/[0.07] text-[#D6CFC6] hover:border-white/[0.2] hover:text-white'
                }`}
              >
                <span>{c.label}</span>
                <span className="text-[10px] font-mono tabular-nums text-[#A69F96]">{count}</span>
              </a>
            );
          })}
        </div>
      </nav>

      {/* ===================================================================== */}
      {/* TOP NUMBERED COLLECTIONS STRIP (ONLY WHEN LIVE PROFILES EXIST)        */}
      {/* Anti-duplication: hidden during 0-profile launch stage                */}
      {/* ===================================================================== */}
      {hasLiveProfiles && (
        <nav aria-label="Colecciones oficiales" className="border-b border-white/[0.06] bg-[#09080A]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center gap-2 overflow-x-auto scrollbar-none">
            <a
              href="/"
              onClick={(e) => {
                if (isPlainLeftClick(e)) {
                  e.preventDefault();
                  setSelectedCategory('todas');
                  setActiveView('discover');
                  onNavigateCategory?.(null);
                }
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                activeView !== 'categories' && selectedCategory === 'todas'
                  ? 'bg-[#D4AF37] text-[#09080A] border-[#D4AF37]'
                  : 'bg-[#131115] text-[#D6CFC6] border-white/[0.08] hover:border-[#D4AF37]/45'
              }`}
            >
              Portada VIP
            </a>

            {EXACT_RELAX_SECTIONS.map((sec, idx) => {
              const indexLabel = String(idx + 1).padStart(2, '0');
              const isSelected = activeView !== 'categories' && selectedCategory === sec.id;
              return (
                <a
                  key={sec.id}
                  href={getCategoryPath(sec.id)}
                  aria-current={isSelected ? 'page' : undefined}
                  onClick={(e) => {
                    if (isPlainLeftClick(e)) {
                      e.preventDefault();
                      handleSelectSectionFromGallery(sec.id);
                    }
                  }}
                  className={`pl-1.5 pr-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border flex items-center gap-2 ${
                    isSelected
                      ? 'bg-[#D4AF37]/15 border-[#D4AF37] text-[#E5C668] font-semibold'
                      : 'bg-[#131115] border-white/[0.08] text-[#D6CFC6] hover:border-[#D4AF37]/45 hover:text-white'
                  }`}
                >
                  {sec.avatarUrl && (
                    <img
                      src={sec.avatarUrl}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-6 h-6 rounded-md object-cover object-top shrink-0"
                    />
                  )}
                  <span className="font-mono text-[10px] text-[#D4AF37] tabular-nums">
                    {indexLabel}
                  </span>
                  <span>{sec.title}</span>
                </a>
              );
            })}
          </div>
        </nav>
      )}

      {/* ===================================================================== */}
      {/* MAIN PHOTO-FIRST GALLERY AREA                                         */}
      {/* ===================================================================== */}
      <div
        ref={gallerySectionRef}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 space-y-10"
      >
        {/* ------------------------------------------------------------------- */}
        {/* STAGE A: LAUNCH MODE (0 LIVE PROFILES -> FOUNDER BANNER + 14 MOSAIC)*/}
        {/* ------------------------------------------------------------------- */}
        {!hasLiveProfiles ? (
          activeCity ? (
            <section className="space-y-6">
              <div className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/35 bg-[#131115] p-6 sm:p-8 space-y-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-2.5 max-w-2xl">
                    <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#D4AF37]">
                      Convocatoria Fundadoras · {activeCity.region}
                    </p>
                    <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F5F1EB]">
                      Primeras Anunciantes Verificadas en {activeCity.name}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#D6CFC6] leading-relaxed">
                      Mantenemos una política estricta sin perfiles ficticios ni fotografías
                      duplicadas. Si atiendes en {activeCity.comunasRelacionadas.slice(0, 3).join(', ')}{' '}
                      y buscas visibilidad preferente en portada con verificación E-KYC y contacto
                      directo por WhatsApp, inaugura la selección oficial de {activeCity.name}.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={onOpenPublish}
                      className="px-5 py-3 rounded-xl bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors"
                    >
                      Publicar Perfil en {activeCity.name}
                    </button>
                    <a
                      href={`/moteles/${activeCity.slug}`}
                      onClick={(e) => {
                        if (isPlainLeftClick(e)) {
                          e.preventDefault();
                          onNavigateMotelsCity?.(activeCity.slug);
                        }
                      }}
                      className="px-5 py-2.5 rounded-xl bg-[#09080A] hover:bg-[#1A171D] border border-[#D4AF37]/40 text-[#E5C668] text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
                    >
                      <Bed className="w-4 h-4 text-[#D4AF37]" />
                      <span>Guía de Moteles en {activeCity.name}</span>
                    </a>
                  </div>
                </div>

                <div className="pt-4 border-t border-white/[0.07] flex flex-wrap items-center gap-2 text-[11px] text-[#A69F96]">
                  <span className="text-[#D4AF37] font-medium">Sectores cubiertos:</span>
                  {activeCity.comunasRelacionadas.map((sector) => (
                    <span
                      key={sector}
                      className="px-2.5 py-1 rounded-md bg-[#09080A] border border-white/[0.08] text-[#D6CFC6]"
                    >
                      {sector}
                    </span>
                  ))}
                </div>
              </div>
            </section>
          ) : activeView === 'section' && selectedCategory !== 'todas' ? (
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <a
                    href="/"
                    onClick={(e) => {
                      if (isPlainLeftClick(e)) {
                        e.preventDefault();
                        setSelectedCategory('todas');
                        setActiveView('discover');
                        onNavigateCategory?.(null);
                      }
                    }}
                    className="text-xs text-[#D4AF37] hover:text-[#E5C668] inline-flex items-center gap-1.5 mb-2 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Volver a las 14 Colecciones</span>
                  </a>
                  <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#F5F1EB]">
                    {currentSectionData.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#A69F96] mt-1">
                    {currentSectionData.subtitle}
                  </p>
                </div>
              </div>

              <div className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-[#131115] p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div className="space-y-2 max-w-xl">
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#D4AF37]">
                    Cupos Fundadoras · Verificación E-KYC
                  </p>
                  <h3 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F5F1EB]">
                    Inaugura la colección {currentSectionData.title} en Chiloé
                  </h3>
                  <p className="text-xs sm:text-sm text-[#D6CFC6] leading-relaxed">
                    No mostramos perfiles ficticios. Las primeras anunciantes verificadas en esta
                    colección obtienen máxima visibilidad en portada y contacto directo por WhatsApp.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenPublish}
                  className="px-5 py-3 rounded-xl bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  Publicar Perfil con E-KYC
                </button>
              </div>
            </section>
          ) : (
            <section className="space-y-4">
              {/* 14 Official Collections 3:4 Editorial Photo Mosaic (Above the Fold) */}
              <div className="flex items-baseline justify-between gap-3">
                <div>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F5F1EB]">
                    Colecciones Oficiales
                  </h2>
                  <p className="text-xs text-[#A69F96] mt-0.5">
                    14 especialidades verificadas · Castro, Ancud, Quellón y Chile
                  </p>
                </div>
                <span className="font-mono text-[11px] text-[#A69F96] tabular-nums shrink-0">
                  01 — 14
                </span>
              </div>

              <RelaxChileSectionsMenu
                onSelectSection={handleSelectSectionFromGallery}
                listings={listings}
                mode="launch"
                prioritizeFirstFour={true}
              />
            </section>
          )
        ) : (
          /* ------------------------------------------------------------------- */
          /* STAGE B: LIVE DIRECTORY MODE (HIGH-DENSITY 2/3/4/5 PHOTO GRID)      */
          /* ------------------------------------------------------------------- */
          <>
            {/* Compact High-Engagement Filter Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1 lg:pb-0">
                <button
                  type="button"
                  onClick={() => setOnlyWithVideo(!onlyWithVideo)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    onlyWithVideo
                      ? 'bg-[#D4AF37]/20 border-[#D4AF37]/60 text-[#E5C668]'
                      : 'bg-[#131115] border-white/[0.08] text-[#D6CFC6] hover:text-white'
                  }`}
                >
                  <Video className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>
                    Con Video{withVideoCount > 0 ? ` (${withVideoCount})` : ''}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyNew(!onlyNew)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    onlyNew
                      ? 'bg-[#D4AF37]/20 border-[#D4AF37]/60 text-[#E5C668]'
                      : 'bg-[#131115] border-white/[0.08] text-[#D6CFC6] hover:text-white'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Nuevas</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyAvailableToday(!onlyAvailableToday)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    onlyAvailableToday
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                      : 'bg-[#131115] border-white/[0.08] text-[#A69F96] hover:text-white'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    Disponible hoy{availableTodayCount > 0 ? ` (${availableTodayCount})` : ''}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyVip(!onlyVip)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    onlyVip
                      ? 'bg-[#D4AF37]/20 border-[#D4AF37]/60 text-[#E5C668]'
                      : 'bg-[#131115] border-white/[0.08] text-[#A69F96] hover:text-white'
                  }`}
                >
                  <Crown className="w-3.5 h-3.5" />
                  <span>VIP</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyElite(!onlyElite)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    onlyElite
                      ? 'bg-[#9F1239]/25 border-[#D4AF37]/60 text-[#E5C668]'
                      : 'bg-[#131115] border-white/[0.08] text-[#A69F96] hover:text-white'
                  }`}
                >
                  <Star className="w-3.5 h-3.5" />
                  <span>Elite</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyTop(!onlyTop)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    onlyTop
                      ? 'bg-[#D4AF37]/20 border-[#D4AF37]/60 text-[#E5C668]'
                      : 'bg-[#131115] border-white/[0.08] text-[#A69F96] hover:text-white'
                  }`}
                >
                  <span>Top</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyVerified(!onlyVerified)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    onlyVerified
                      ? 'bg-[#D4AF37]/15 border-[#D4AF37]/50 text-[#E5C668]'
                      : 'bg-[#131115] border-white/[0.08] text-[#A69F96] hover:text-white'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Verificadas</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyFavorites(!onlyFavorites)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    onlyFavorites
                      ? 'bg-[#9F1239]/25 border-[#BE123C] text-rose-200'
                      : 'bg-[#131115] border-white/[0.08] text-[#A69F96] hover:text-white'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-rose-400 text-rose-400' : ''}`} />
                  <span className="tabular-nums">Favoritas ({favorites.length})</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 bg-[#131115] border border-white/[0.08] rounded-lg px-2.5 py-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                  <select
                    value={modalityFilter}
                    onChange={(e) =>
                      setModalityFilter(e.target.value as 'all' | 'place' | 'delivery')
                    }
                    aria-label="Filtrar por modalidad de atención"
                    className="bg-transparent text-xs text-[#D6CFC6] focus:outline-none cursor-pointer"
                  >
                    <option value="all" className="bg-[#131115]">
                      Toda modalidad
                    </option>
                    <option value="place" className="bg-[#131115]">
                      Lugar propio
                    </option>
                    <option value="delivery" className="bg-[#131115]">
                      Hoteles / cabañas
                    </option>
                  </select>
                </div>

                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(
                      e.target.value as 'featured' | 'recent' | 'price_asc' | 'price_desc'
                    )
                  }
                  aria-label="Ordenar perfiles"
                  className="bg-[#131115] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-xs text-[#D6CFC6] focus:outline-none focus:border-[#D4AF37] cursor-pointer"
                >
                  <option value="featured">VIP & Destacadas</option>
                  <option value="recent">Más recientes</option>
                  <option value="price_asc">Menor tarifa</option>
                  <option value="price_desc">Mayor tarifa</option>
                </select>

                <span className="text-xs text-[#A69F96] font-mono tabular-nums">
                  {visibleListings.length}{' '}
                  {visibleListings.length === 1 ? 'perfil' : 'perfiles'}
                </span>
              </div>
            </div>

            {/* Active Profiles High-Density Photo-First Grid */}
            <section className="space-y-4">
              {activeView === 'section' && selectedCategory !== 'todas' && (
                <div className="flex items-baseline justify-between gap-3">
                  <div>
                    <a
                      href="/"
                      onClick={(e) => {
                        if (isPlainLeftClick(e)) {
                          e.preventDefault();
                          setSelectedCategory('todas');
                          setActiveView('discover');
                          onNavigateCategory?.(null);
                        }
                      }}
                      className="text-xs text-[#D4AF37] hover:text-[#E5C668] inline-flex items-center gap-1.5 mb-1 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Volver a Portada VIP</span>
                    </a>
                    <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F5F1EB]">
                      {currentSectionData.title}
                    </h2>
                  </div>
                </div>
              )}

              {visibleListings.length === 0 ? (
                activeCity ? (
                  <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#131115] p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                    <div className="space-y-2 max-w-2xl">
                      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#D4AF37]">
                        Convocatoria Oficial · {activeCity.region}
                      </p>
                      <h3 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F5F1EB]">
                        Sé de las primeras anunciantes verificadas en {activeCity.name}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#D6CFC6] leading-relaxed">
                        Aún no hay perfiles activos con estos filtros en {activeCity.name}. No
                        publicamos anuncios ficticios: si ofreces atención independiente en{' '}
                        {activeCity.comunasRelacionadas.slice(0, 3).join(', ')}, publica tu perfil
                        verificado con E-KYC o explora la guía local de moteles.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={onOpenPublish}
                        className="px-5 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] text-xs font-semibold cursor-pointer"
                      >
                        Publicar en {activeCity.name}
                      </button>
                      <a
                        href={`/moteles/${activeCity.slug}`}
                        onClick={(e) => {
                          if (isPlainLeftClick(e)) {
                            e.preventDefault();
                            onNavigateMotelsCity?.(activeCity.slug);
                          }
                        }}
                        className="px-4 py-2.5 rounded-xl bg-[#09080A] border border-[#D4AF37]/40 text-[#E5C668] text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <Bed className="w-3.5 h-3.5" />
                        <span>Moteles {activeCity.name}</span>
                      </a>
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-[#D6CFC6] text-xs font-medium cursor-pointer"
                      >
                        Ver todo Chile
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12 bg-[#131115] border border-white/[0.08] rounded-2xl p-6 space-y-3">
                    <h3 className="font-editorial text-2xl font-semibold text-[#F5F1EB]">
                      Sin resultados para estos filtros
                    </h3>
                    <p className="text-xs text-[#A69F96] max-w-md mx-auto">
                      Prueba ampliando a todas las comunas o restableciendo los filtros activos.
                    </p>
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="px-5 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] text-xs font-semibold cursor-pointer"
                    >
                      Restablecer Filtros
                    </button>
                  </div>
                )
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-2.5 sm:gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                    {paginatedListings.map((listing, idx) => (
                      <ListingCard
                        key={listing.id}
                        listing={listing}
                        onSelect={onSelectListing}
                        onWhatsAppClick={onWhatsAppClick}
                        isFavorite={favorites.includes(listing.id)}
                        onToggleFavorite={onToggleFavorite}
                        priority={idx < 4}
                      />
                    ))}
                  </div>

                  {visibleListings.length > visibleCount && (
                    <div className="pt-3 flex justify-center">
                      <button
                        type="button"
                        onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                        className="px-6 py-2.5 rounded-xl bg-[#131115] hover:bg-[#1A171D] border border-[#D4AF37]/40 hover:border-[#D4AF37] text-[#E5C668] text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Cargar más perfiles ({visibleListings.length - visibleCount} restantes)
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>

            {/* Editorial Numbered Index 01–14 Below Active Profiles */}
            <section className="pt-8 border-t border-white/[0.08] space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F5F1EB]">
                    Colecciones Oficiales
                  </h2>
                  <p className="text-xs sm:text-sm text-[#A69F96] mt-0.5">
                    Explora las 14 especialidades verificadas de RelaxChiloé.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenPublish}
                  className="text-xs font-semibold text-[#D4AF37] hover:text-[#E5C668] inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Publicar tu perfil con E-KYC</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <RelaxChileSectionsMenu
                onSelectSection={handleSelectSectionFromGallery}
                listings={listings}
                mode="directory"
                prioritizeFirstFour={false}
              />
            </section>
          </>
        )}

        {/* ===================================================================== */}
        {/* CITY-SPECIFIC EDITORIAL COPY + LOCAL FAQ ACCORDION (ANTI-THIN-CONTENT)*/}
        {/* ===================================================================== */}
        {activeCity && (
          <section
            aria-label={`Guía editorial y preguntas frecuentes de ${activeCity.name}`}
            className="pt-8 border-t border-white/[0.08] grid grid-cols-1 lg:grid-cols-12 gap-6"
          >
            <div className="lg:col-span-7 bg-[#131115] border border-white/[0.08] rounded-2xl p-6 sm:p-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D4AF37]">
                  Guía Local Verificada · {activeCity.region}
                </p>
                <a
                  href={`/moteles/${activeCity.slug}`}
                  onClick={(e) => {
                    if (isPlainLeftClick(e)) {
                      e.preventDefault();
                      onNavigateMotelsCity?.(activeCity.slug);
                    }
                  }}
                  className="text-xs font-semibold text-[#E5C668] hover:underline inline-flex items-center gap-1.5"
                >
                  <Bed className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Moteles en {activeCity.name}</span>
                </a>
              </div>

              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F5F1EB]">
                Encuentros verificados y discreción en {activeCity.name}
              </h2>

              <p className="text-xs sm:text-sm text-[#D6CFC6] leading-relaxed">
                {activeCity.editorialCopy}
              </p>

              <div className="pt-3 border-t border-white/[0.07] flex flex-wrap items-center gap-2 text-xs">
                <span className="text-[#A69F96]">Explora también:</span>
                {activeCity.neighborSlugs.map((slug) => {
                  const neighbor = getCityBySlug(slug);
                  if (!neighbor) return null;
                  return (
                    <a
                      key={neighbor.slug}
                      href={`/${neighbor.slug}`}
                      onClick={(e) => {
                        if (isPlainLeftClick(e)) {
                          e.preventDefault();
                          onNavigateCity?.(neighbor.slug);
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#09080A] border border-white/[0.08] text-[#D6CFC6] hover:border-[#D4AF37]/50 hover:text-[#E5C668] transition-colors"
                    >
                      {neighbor.name}
                    </a>
                  );
                })}
                <a
                  href="/"
                  onClick={(e) => {
                    if (isPlainLeftClick(e)) {
                      e.preventDefault();
                      setSelectedRegion('chiloe');
                      onNavigateCity?.(null);
                    }
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#09080A] border border-[#D4AF37]/30 text-[#E5C668] hover:bg-[#D4AF37]/10 transition-colors"
                >
                  Archipiélago de Chiloé
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#131115] border border-white/[0.08] rounded-2xl p-6 sm:p-7 space-y-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D4AF37]">
                  Preguntas Frecuentes
                </p>
                <h2 className="font-editorial text-2xl font-semibold text-[#F5F1EB] mt-0.5">
                  Consultas en {activeCity.name}
                </h2>
              </div>

              <div className="divide-y divide-white/[0.08]">
                {activeCity.localFaqs.map((faq, idx) => {
                  const isOpen = openFaqIndex === idx;
                  return (
                    <div key={faq.question} className="py-3 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                        className="w-full text-left flex items-start justify-between gap-3 cursor-pointer group"
                      >
                        <span className="text-xs sm:text-sm font-medium text-[#F5F1EB] group-hover:text-[#E5C668] transition-colors">
                          {faq.question}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5 transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="mt-2 text-xs text-[#A69F96] leading-relaxed">{faq.answer}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </div>

      {/* ===================================================================== */}
      {/* QUIET EDITORIAL FOOTER                                                */}
      {/* ===================================================================== */}
      <footer className="mt-16 border-t border-white/[0.08] bg-[#070608] py-10 px-4 sm:px-6 lg:px-8 text-xs text-[#A69F96]">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.06]">
            <div>
              <span className="font-editorial text-xl font-semibold tracking-wider text-[#F5F1EB]">
                RELAX <span className="text-[#D4AF37]">CHILOÉ</span>
              </span>
              <p className="text-xs text-[#A69F96] mt-1">
                Directorio clasificado para adultos (+18) · Archipiélago de Chiloé y Chile.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
              <a
                href="/foro"
                onClick={(e) => {
                  if (isPlainLeftClick(e)) {
                    e.preventDefault();
                    onOpenForum();
                  }
                }}
                className="hover:text-[#F5F1EB] transition-colors cursor-pointer"
              >
                Foro & Seguridad
              </a>
              <a
                href="/relatos"
                onClick={(e) => {
                  if (isPlainLeftClick(e)) {
                    e.preventDefault();
                    onOpenStories();
                  }
                }}
                className="hover:text-[#F5F1EB] transition-colors cursor-pointer"
              >
                Relatos
              </a>
              <a
                href="/moteles"
                onClick={(e) => {
                  if (isPlainLeftClick(e)) {
                    e.preventDefault();
                    onOpenMotels();
                  }
                }}
                className="hover:text-[#F5F1EB] transition-colors cursor-pointer"
              >
                Guía de Moteles
              </a>
              <button
                type="button"
                onClick={() => setIsGeneralReportOpen(true)}
                className="text-rose-300 hover:text-rose-200 font-medium cursor-pointer inline-flex items-center gap-1.5"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Denuncia / Baja sin Registro</span>
              </button>
              <button
                type="button"
                onClick={() => setIsLegalModalOpen(true)}
                className="text-[#D4AF37] hover:text-[#E5C668] font-medium cursor-pointer inline-flex items-center gap-1.5"
              >
                <Scale className="w-3.5 h-3.5" />
                <span>Marco Legal Chile & ARCOP</span>
              </button>
              <PWAInstallButton />
            </div>
          </div>

          {/* Discreet SEO Geographic Index: Chiloé Core + Cobertura Nacional 8 Ciudades */}
          <div className="pb-5 border-b border-white/[0.06] grid grid-cols-1 lg:grid-cols-2 gap-6">
            <nav
              aria-label="Directorio local por comunas de Chiloé"
              className="space-y-2"
            >
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#D4AF37]/85">
                Cobertura en el Archipiélago de Chiloé
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-[#A69F96]">
                {CHILOE_COMMUNE_ROUTES.map((c) => (
                  <a
                    key={c.slug}
                    href={`/chiloe/${c.slug}`}
                    onClick={(e) => {
                      if (isPlainLeftClick(e)) {
                        e.preventDefault();
                        handleQuickCommuneToggle(c.slug, c.label);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }
                    }}
                    className="hover:text-[#E5C668] transition-colors"
                  >
                    Avisos en {c.label}
                  </a>
                ))}
                <a
                  href="/moteles"
                  onClick={(e) => {
                    if (isPlainLeftClick(e)) {
                      e.preventDefault();
                      onOpenMotels();
                    }
                  }}
                  className="text-[#D6CFC6] hover:text-[#E5C668] transition-colors"
                >
                  Guía de Moteles y Cabañas de Chiloé
                </a>
              </div>
            </nav>

            <nav aria-label="Cobertura en Chile" className="space-y-2">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#D4AF37]/85">
                Cobertura en Chile
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-[#A69F96]">
                {CITIES_SEO_CONFIG.map((city) => (
                  <a
                    key={city.slug}
                    href={`/${city.slug}`}
                    onClick={(e) => {
                      if (isPlainLeftClick(e)) {
                        e.preventDefault();
                        onNavigateCity?.(city.slug);
                      }
                    }}
                    className="hover:text-[#E5C668] transition-colors"
                  >
                    Avisos en {city.name}
                  </a>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#7E7870] pt-1">
                {CITIES_SEO_CONFIG.map((city) => (
                  <a
                    key={`motels-${city.slug}`}
                    href={`/moteles/${city.slug}`}
                    onClick={(e) => {
                      if (isPlainLeftClick(e)) {
                        e.preventDefault();
                        onNavigateMotelsCity?.(city.slug);
                      }
                    }}
                    className="hover:text-[#D6CFC6] transition-colors"
                  >
                    Moteles en {city.name}
                  </a>
                ))}
              </div>
            </nav>
          </div>

          <p className="text-[11px] leading-relaxed text-[#7E7870] max-w-4xl">
            Aviso Legal (Art. 367 Código Penal de Chile, Leyes 20.526, 21.430, 19.628 y 21.719):
            RelaxChiloé opera estrictamente como plataforma publicitaria neutra entre personas
            mayores de 18 años con verificación reforzada de identidad E-KYC y prueba de vida. No
            intermedia encuentros ni percibe comisiones por acuerdos privados. Tolerancia cero frente
            a menores de edad y doxxing.
          </p>
        </div>
      </footer>

      {/* Subtle Scroll to Top */}
      <button
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="fixed bottom-20 md:bottom-5 right-4 sm:right-5 z-30 w-10 h-10 rounded-full bg-[#131115]/90 hover:bg-[#D4AF37] text-[#D4AF37] hover:text-[#09080A] border border-[#D4AF37]/40 backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer"
        aria-label="Volver arriba"
        title="Volver arriba"
      >
        <ArrowUp className="w-4 h-4" />
      </button>

      {/* Unauthenticated General Report / Child-Safety Takedown Modal */}
      <ReportModal
        isOpen={isGeneralReportOpen}
        onClose={() => setIsGeneralReportOpen(false)}
        targetId="general"
        targetName="Canal Prioritario RelaxChiloé"
        targetType="general"
        defaultReason="menor_de_edad"
      />

      {/* Public Legal Compliance Modal */}
      {isLegalModalOpen && (
        <div
          onClick={() => setIsLegalModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl bg-[#131115] border border-white/[0.1] rounded-2xl p-6 sm:p-8 shadow-2xl text-[#E5DFD7] my-auto space-y-5"
          >
            <button
              onClick={() => setIsLegalModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-[#A69F96] hover:text-white transition-colors cursor-pointer"
              aria-label="Cerrar marco legal"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#D4AF37]">
                Marco Regulatorio República de Chile · v2.0
              </p>
              <h3 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F5F1EB] mt-1">
                Términos Legales, E-KYC y Protección de Datos
              </h3>
            </div>

            <div className="space-y-4 text-xs text-[#D6CFC6] leading-relaxed max-h-[60vh] overflow-y-auto pr-2 divide-y divide-white/[0.08]">
              <div className="pt-1">
                <strong className="text-[#E5C668] block mb-1">
                  1. Naturaleza Publicitaria Neutra (Art. 367 Código Penal)
                </strong>
                <p>
                  RelaxChiloé es una plataforma exclusivamente publicitaria y tecnológica. No ejerce
                  intermediación, control horario, fijación de tarifas ni percepción de comisiones
                  sobre acuerdos privados entre adultos.
                </p>
              </div>

              <div className="pt-4">
                <strong className="text-rose-300 block mb-1">
                  2. Tolerancia Cero frente a Menores de Edad (Leyes 20.526 y 21.430)
                </strong>
                <p>
                  Queda prohibido el acceso o publicación a menores de 18 años. Toda anunciante
                  supera verificación E-KYC reforzada (RUT Módulo 11, cédula anverso/reverso y
                  selfie de prueba de vida) antes de cualquier visibilidad pública.
                </p>
              </div>

              <div className="pt-4">
                <strong className="text-[#E5C668] block mb-1">
                  3. Protección de Datos y Derechos ARCOP (Leyes 19.628 y 21.719)
                </strong>
                <p>
                  Los documentos de verificación se almacenan estrictamente aislados de los perfiles
                  públicos, con registro de auditoría en cada acceso administrativo. Toda anunciante
                  puede ejercer su derecho de supresión (ARCOP) eliminando su perfil y purgando sus
                  datos E-KYC desde «Mis Anuncios». Todas las fotos públicas pasan por eliminación
                  automática de metadatos EXIF/GPS antes de publicarse.
                </p>
              </div>

              <div className="pt-4">
                <strong className="text-[#E5C668] block mb-1">
                  4. Política Anti-Doxxing y Canal de Baja Inmediata
                </strong>
                <p>
                  Está estrictamente prohibido publicar nombres reales, RUTs, direcciones privadas,
                  correos o fotografías de terceros en el foro o reseñas. Cualquier persona puede
                  reportar uso no consentido de imagen o suplantación para remoción prioritaria.
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setIsLegalModalOpen(false)}
                className="px-6 py-2.5 rounded-lg bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] font-semibold text-xs transition-colors cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
