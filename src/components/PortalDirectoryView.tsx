import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  ShieldCheck,
  Heart,
  ArrowLeft,
  ChevronRight,
  Scale,
  X,
  ArrowUp,
  Clock,
  MapPin,
  Flag,
  SlidersHorizontal,
} from 'lucide-react';
import { CategoryType, Listing } from '../types';
import {
  CHILE_REGIONS,
  EXACT_RELAX_SECTIONS,
  HERO_BANNER_IMAGE,
} from '../constants/catalogConfig';
import { isAvailableTodayActive } from '../utils/chileValidation';
import { ListingCard } from './ListingCard';
import { RelaxChileSectionsMenu } from './RelaxChileSectionsMenu';
import { ReportModal } from './ReportModal';
import { PWAInstallButton } from './PWAInstallButton';

interface PortalDirectoryViewProps {
  listings: Listing[];
  selectedRegion: string;
  setSelectedRegion: (reg: string) => void;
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

const FEATURED_FILTER_TABS: Array<{ id: CategoryType | 'todas'; label: string }> = [
  { id: 'todas', label: 'Portada VIP' },
  { id: 'elite', label: 'Elite' },
  { id: 'destacadas_vip', label: 'Destacadas VIP' },
  { id: 'destacadas_top', label: 'Top' },
  { id: 'creadoras_contenido', label: 'Creadoras' },
  { id: 'masajistas', label: 'Masajistas' },
  { id: 'chiloe', label: 'Chiloé Local' },
  { id: 'maduras', label: 'Maduras' },
  { id: 'trans', label: 'Trans' },
];

const CHILOE_QUICK_COMMUNES = [
  { label: 'Castro', match: 'castro' },
  { label: 'Ancud', match: 'ancud' },
  { label: 'Quellón', match: 'quellón' },
  { label: 'Dalcahue', match: 'dalcahue' },
  { label: 'Chonchi', match: 'chonchi' },
  { label: 'Quemchi', match: 'quemchi' },
  { label: 'Curaco de Vélez', match: 'curaco' },
  { label: 'Achao', match: 'achao' },
];

const PAGE_SIZE = 9;

export const PortalDirectoryView: React.FC<PortalDirectoryViewProps> = ({
  listings,
  selectedRegion,
  setSelectedRegion,
  onSelectListing,
  onWhatsAppClick,
  onOpenPublish,
  onOpenForum,
  onOpenStories,
  onOpenMotels,
  favorites = [],
  onToggleFavorite,
}) => {
  const [activeView, setActiveView] = useState<'discover' | 'section' | 'categories'>('discover');
  const [selectedCategory, setSelectedCategory] = useState<CategoryType | 'todas'>('todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedComuna, setSelectedComuna] = useState('all');
  const [modalityFilter, setModalityFilter] = useState<'all' | 'place' | 'delivery'>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'recent' | 'price_asc' | 'price_desc'>('featured');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [onlyAvailableToday, setOnlyAvailableToday] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [isLegalModalOpen, setIsLegalModalOpen] = useState(false);
  const [isGeneralReportOpen, setIsGeneralReportOpen] = useState(false);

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

  const chiloeCommuneCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    CHILOE_QUICK_COMMUNES.forEach((c) => {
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
      if (selectedRegion !== 'all' && item.region !== selectedRegion) return false;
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
      if (sortBy === 'recent') {
        return (b.publishedAt || '').localeCompare(a.publishedAt || '') || (b.bumpedAt || 0) - (a.bumpedAt || 0);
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
    selectedCategory,
    selectedRegion,
    selectedComuna,
    modalityFilter,
    sortBy,
    onlyVerified,
    onlyAvailableToday,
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickCommuneToggle = (communeLabel: string) => {
    const isSame = selectedComuna.toLowerCase().startsWith(communeLabel.toLowerCase());
    if (isSame) {
      setSelectedComuna('all');
    } else {
      setSelectedRegion('chiloe');
      const exactMatch = CHILE_REGIONS[0].comunas.find((c) =>
        c.toLowerCase().startsWith(communeLabel.toLowerCase())
      );
      setSelectedComuna(exactMatch || communeLabel);
      setActiveView('discover');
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
    setOnlyFavorites(false);
  };

  return (
    <div className="pb-24 md:pb-16">
      {/* ===================================================================== */}
      {/* SECTION 1: FULL-BLEED ATMOSPHERIC EDITORIAL HERO                      */}
      {/* ===================================================================== */}
      <section className="relative overflow-hidden border-b border-white/[0.08]">
        <div className="absolute inset-0">
          <img
            src={HERO_BANNER_IMAGE}
            alt="Salón nocturno frente al fiordo de Castro, Chiloé"
            referrerPolicy="no-referrer"
            fetchPriority="high"
            className="w-full h-full object-cover object-center scale-[1.01]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09080A] via-[#09080A]/80 to-[#09080A]/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09080A] via-transparent to-[#09080A]/40" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 sm:pt-16 sm:pb-18">
          <div className="max-w-2xl space-y-5">
            <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#D4AF37]">
              Chiloé · Los Lagos · Directorio Privado +18
            </p>

            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[56px] font-semibold text-[#F5F1EB] leading-[1.06] text-balance">
              Discreción, elegancia y encuentros reales en Chiloé
            </h1>

            <p className="text-sm sm:text-base text-[#D6CFC6] leading-relaxed max-w-xl">
              Explora perfiles verificados con fotografía real, creadoras de contenido y moteles
              privados en Castro, Ancud y Quellón. Contacto directo por WhatsApp sin intermediarios.
            </p>
          </div>

          {/* Integrated Search & Location Control Strip */}
          <div className="mt-8 bg-[#131115]/90 backdrop-blur-xl border border-white/[0.12] rounded-2xl p-2.5 shadow-2xl flex flex-col md:flex-row items-stretch gap-2 max-w-5xl">
            <div className="flex-1 relative flex items-center">
              <Search className="w-4 h-4 text-[#A69F96] absolute left-3.5 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nombre, servicio, masaje, creadora o comuna..."
                className="w-full bg-[#09080A]/80 border border-white/[0.08] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#F5F1EB] placeholder-[#A69F96] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <select
              value={selectedRegion}
              onChange={(e) => {
                setSelectedRegion(e.target.value);
                setSelectedComuna('all');
              }}
              aria-label="Seleccionar región"
              className="md:w-56 bg-[#09080A]/80 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#F5F1EB] focus:outline-none focus:border-[#D4AF37] cursor-pointer"
            >
              <option value="all">Todo Chile</option>
              {CHILE_REGIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>

            <select
              value={selectedComuna}
              onChange={(e) => setSelectedComuna(e.target.value)}
              aria-label="Seleccionar comuna"
              className="md:w-44 bg-[#09080A]/80 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#F5F1EB] focus:outline-none focus:border-[#D4AF37] cursor-pointer"
            >
              <option value="all">Todas las comunas</option>
              {availableComunas.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Subtle Quiet Trust & Quick Navigation Bar */}
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#A69F96]">
            <span>{listings.length} perfiles activos</span>
            <span aria-hidden="true" className="text-white/25">
              ·
            </span>
            <span>Verificación E-KYC con prueba de vida</span>
            <span aria-hidden="true" className="text-white/25">
              ·
            </span>
            <button
              onClick={onOpenMotels}
              className="text-[#E5C668] hover:text-[#F5F1EB] transition-colors cursor-pointer"
            >
              Ver Guía de Moteles en Chiloé
            </button>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* CHILOÉ 8-COMMUNE QUICK GEOGRAPHIC BAR                                 */}
      {/* ===================================================================== */}
      <div className="border-b border-white/[0.06] bg-[#0D0B0F]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-2 overflow-x-auto scrollbar-none">
          <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#D4AF37] font-semibold shrink-0 pr-2 border-r border-white/[0.08]">
            <MapPin className="w-3.5 h-3.5" />
            <span>Chiloé</span>
          </span>
          {CHILOE_QUICK_COMMUNES.map((c) => {
            const count = chiloeCommuneCounts[c.label] || 0;
            const isSelected = selectedComuna.toLowerCase().startsWith(c.label.toLowerCase());
            return (
              <button
                key={c.label}
                type="button"
                onClick={() => handleQuickCommuneToggle(c.label)}
                className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer border flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-[#D4AF37]/20 border-[#D4AF37]/60 text-[#E5C668] font-semibold'
                    : 'bg-[#131115] border-white/[0.07] text-[#D6CFC6] hover:border-white/[0.2] hover:text-white'
                }`}
              >
                <span>{c.label}</span>
                {count > 0 && (
                  <span className="text-[10px] font-mono tabular-nums text-[#A69F96]">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* SECTION 2: FEATURED PROFILES GALLERY & CATEGORY CONTROLS              */}
      {/* ===================================================================== */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-12">
        {/* Filter Toolbar & View Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
          {/* Interactive Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1 lg:pb-0">
            {FEATURED_FILTER_TABS.map((tab) => {
              const isSelected = activeView !== 'categories' && selectedCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setSelectedCategory(tab.id);
                    setActiveView(tab.id === 'todas' ? 'discover' : 'section');
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#D4AF37] text-[#09080A] font-semibold'
                      : 'bg-[#131115] text-[#D6CFC6] hover:text-white border border-white/[0.08]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Right Functional Toggles */}
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              onClick={() => setOnlyAvailableToday(!onlyAvailableToday)}
              className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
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
              onClick={() => setOnlyVerified(!onlyVerified)}
              className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                onlyVerified
                  ? 'bg-[#D4AF37]/15 border-[#D4AF37]/50 text-[#E5C668]'
                  : 'bg-[#131115] border-white/[0.08] text-[#A69F96] hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Verificadas</span>
            </button>

            <button
              onClick={() => setOnlyFavorites(!onlyFavorites)}
              className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                onlyFavorites
                  ? 'bg-[#9F1239]/25 border-[#BE123C] text-rose-200'
                  : 'bg-[#131115] border-white/[0.08] text-[#A69F96] hover:text-white'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-rose-400 text-rose-400' : ''}`} />
              <span>Favoritas ({favorites.length})</span>
            </button>

            <button
              onClick={() =>
                setActiveView(activeView === 'categories' ? 'discover' : 'categories')
              }
              className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                activeView === 'categories'
                  ? 'bg-white text-[#09080A] border-white font-semibold'
                  : 'bg-[#131115] border-white/[0.08] text-[#E5C668] hover:border-[#D4AF37]/50'
              }`}
            >
              {activeView === 'categories' ? 'Ver Perfiles' : 'Todas las Categorías (14)'}
            </button>
          </div>
        </div>

        {/* VIEW A: DEDICATED CATEGORIES INDEX ONLY */}
        {activeView === 'categories' && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#F5F1EB]">
                  Explorar por Categoría
                </h2>
                <p className="text-sm text-[#A69F96] mt-1">
                  Selecciona una especialidad para ver los perfiles verificados disponibles.
                </p>
              </div>
              <button
                onClick={() => setActiveView('discover')}
                className="text-xs font-medium text-[#D4AF37] hover:text-[#E5C668] flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Volver a Portada VIP</span>
              </button>
            </div>

            <RelaxChileSectionsMenu
              onSelectSection={handleSelectSectionFromGallery}
              listings={listings}
            />
          </section>
        )}

        {/* VIEW B: DISCOVER (FEATURED GALLERY + CATEGORIES BELOW) OR SINGLE SECTION */}
        {activeView !== 'categories' && (
          <>
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  {activeView === 'section' && selectedCategory !== 'todas' ? (
                    <>
                      <button
                        onClick={() => {
                          setSelectedCategory('todas');
                          setActiveView('discover');
                        }}
                        className="text-xs text-[#D4AF37] hover:text-[#E5C668] inline-flex items-center gap-1.5 mb-2 cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Volver a Portada VIP</span>
                      </button>
                      <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#F5F1EB]">
                        {currentSectionData.title}
                      </h2>
                      <p className="text-sm text-[#A69F96] mt-1">{currentSectionData.subtitle}</p>
                    </>
                  ) : (
                    <>
                      <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#F5F1EB]">
                        Selección Destacada
                      </h2>
                      <p className="text-sm text-[#A69F96] mt-1">
                        Perfiles VIP y verificados ordenados por disponibilidad real en tu zona.
                      </p>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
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
                    className="bg-[#131115] border border-white/[0.08] rounded-lg px-3 py-1.5 text-xs text-[#D6CFC6] focus:outline-none focus:border-[#D4AF37] cursor-pointer"
                  >
                    <option value="featured">Orden: VIP & Destacadas</option>
                    <option value="recent">Más recientes</option>
                    <option value="price_asc">Tarifa: menor a mayor</option>
                    <option value="price_desc">Tarifa: mayor a menor</option>
                  </select>

                  <span className="text-xs text-[#A69F96] tabular-nums">
                    {visibleListings.length}{' '}
                    {visibleListings.length === 1 ? 'perfil' : 'perfiles'}
                  </span>
                </div>
              </div>

              {visibleListings.length === 0 ? (
                <div className="text-center py-16 bg-[#131115] border border-white/[0.08] rounded-2xl p-8 space-y-4">
                  <h3 className="font-editorial text-2xl font-semibold text-[#F5F1EB]">
                    {listings.length === 0
                      ? 'Aún no hay perfiles activos publicados'
                      : 'No encontramos perfiles con estos filtros'}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#A69F96] max-w-md mx-auto">
                    {listings.length === 0
                      ? 'Los anuncios reales con verificación E-KYC aparecerán aquí automáticamente una vez aprobados en administración.'
                      : onlyAvailableToday
                      ? 'Por el momento ninguna anunciante ha activado el estado "Disponible hoy" en esta selección. Puedes desactivar ese filtro para explorar todo el directorio.'
                      : 'Prueba ampliando la búsqueda a todas las regiones o restableciendo los filtros.'}
                  </p>
                  {listings.length === 0 ? (
                    <button
                      onClick={onOpenPublish}
                      className="px-5 py-2.5 rounded-lg bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] text-xs font-semibold cursor-pointer"
                    >
                      Publicar Primer Anuncio
                    </button>
                  ) : (
                    <button
                      onClick={resetFilters}
                      className="px-5 py-2.5 rounded-lg bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] text-xs font-semibold cursor-pointer"
                    >
                      Restablecer Filtros
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
                    {paginatedListings.map((listing) => (
                      <ListingCard
                        key={listing.id}
                        listing={listing}
                        onSelect={onSelectListing}
                        onWhatsAppClick={onWhatsAppClick}
                        isFavorite={favorites.includes(listing.id)}
                        onToggleFavorite={onToggleFavorite}
                      />
                    ))}
                  </div>

                  {visibleListings.length > visibleCount && (
                    <div className="pt-4 flex justify-center">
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

            {/* SECTION 3: EDITORIAL CATEGORIES INDEX BELOW FEATURED PROFILES */}
            <section className="pt-8 border-t border-white/[0.08] space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#F5F1EB]">
                    Colecciones Oficiales
                  </h2>
                  <p className="text-sm text-[#A69F96] mt-1">
                    Accede directamente a cada especialidad: Elite, Creadoras de Contenido, Spa y más.
                  </p>
                </div>
                <button
                  onClick={onOpenPublish}
                  className="text-xs font-semibold text-[#D4AF37] hover:text-[#E5C668] inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>¿Quieres anunciar tu perfil? Publicar ahora</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <RelaxChileSectionsMenu
                onSelectSection={handleSelectSectionFromGallery}
                listings={listings}
              />
            </section>
          </>
        )}
      </div>

      {/* ===================================================================== */}
      {/* SECTION 4: QUIET EDITORIAL FOOTER                                     */}
      {/* ===================================================================== */}
      <footer className="mt-20 border-t border-white/[0.08] bg-[#070608] py-12 px-4 sm:px-6 lg:px-8 text-xs text-[#A69F96]">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-white/[0.06]">
            <div>
              <span className="font-editorial text-xl font-semibold tracking-wider text-[#F5F1EB]">
                RELAX <span className="text-[#D4AF37]">CHILOÉ</span>
              </span>
              <p className="text-xs text-[#A69F96] mt-1">
                Directorio clasificado para adultos (+18) · Castro, Ancud, Quellón y Chile.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
              <button onClick={onOpenForum} className="hover:text-[#F5F1EB] transition-colors cursor-pointer">
                Foro & Seguridad
              </button>
              <button onClick={onOpenStories} className="hover:text-[#F5F1EB] transition-colors cursor-pointer">
                Relatos
              </button>
              <button onClick={onOpenMotels} className="hover:text-[#F5F1EB] transition-colors cursor-pointer">
                Guía de Moteles
              </button>
              <button
                onClick={() => setIsGeneralReportOpen(true)}
                className="text-rose-300 hover:text-rose-200 font-medium cursor-pointer inline-flex items-center gap-1.5"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Denuncia / Baja sin Registro</span>
              </button>
              <button
                onClick={() => setIsLegalModalOpen(true)}
                className="text-[#D4AF37] hover:text-[#E5C668] font-medium cursor-pointer inline-flex items-center gap-1.5"
              >
                <Scale className="w-3.5 h-3.5" />
                <span>Marco Legal Chile & ARCOP</span>
              </button>
              <PWAInstallButton />
            </div>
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
