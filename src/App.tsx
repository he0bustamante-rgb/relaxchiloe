/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useState, useEffect, useMemo, useCallback } from 'react';
import { Navbar, PublicNavTab } from './components/Navbar';
import { AgeGateModal } from './components/AgeGateModal';
import { AuthModal } from './components/AuthModal';
import { PortalDirectoryView } from './components/PortalDirectoryView';
import { ListingDetailModal } from './components/ListingDetailModal';
import { WhatsAppSimulationModal } from './components/WhatsAppSimulationModal';
import { CategoryType, Listing } from './types';
import { useAuth } from './contexts/AuthContext';
import { EXACT_RELAX_SECTIONS } from './constants/catalogConfig';
import {
  findCityBySlugInChile,
  findRegionByAny,
  getCategoryFromPathname,
  getCategoryPath,
  getCityBySlug,
  getCitySlugFromPathname,
  getCommuneBySlug,
  getCommuneSlugFromPathname,
  getMotelCitySlugFromPathname,
  getRegionSlugFromPathname,
  matchesCityFilter,
  matchesRegionFilter,
  syncClientSeoMeta,
} from './utils/seoRoutes';
import {
  recordListingView,
  recordListingWhatsAppClick,
  SiteMediaMap,
  subscribeActiveListings,
  subscribeMyListings,
  subscribeSiteMedia,
} from './services/api';

const ExternalAdminPortal = lazy(() =>
  import('./components/ExternalAdminPortal').then((module) => ({
    default: module.ExternalAdminPortal,
  }))
);
const ForumSectionView = lazy(() =>
  import('./components/ForumSectionView').then((module) => ({
    default: module.ForumSectionView,
  }))
);
const StoriesSectionView = lazy(() =>
  import('./components/StoriesSectionView').then((module) => ({
    default: module.StoriesSectionView,
  }))
);
const MotelGuideView = lazy(() =>
  import('./components/MotelGuideView').then((module) => ({
    default: module.MotelGuideView,
  }))
);
const PublishModal = lazy(() =>
  import('./components/PublishModal').then((module) => ({
    default: module.PublishModal,
  }))
);
const AdvertiserDashboardModal = lazy(() =>
  import('./components/AdvertiserDashboardModal').then((module) => ({
    default: module.AdvertiserDashboardModal,
  }))
);

const checkIsAdminRoute = () => {
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  const search = window.location.search.toLowerCase();
  return (
    hash.includes('admin') ||
    search.includes('admin') ||
    path.startsWith('/admin')
  );
};

const getTabFromLocation = (): PublicNavTab => {
  const path = window.location.pathname.toLowerCase();
  if (path.startsWith('/foro')) return 'forum';
  if (path.startsWith('/relatos')) return 'stories';
  if (path.startsWith('/moteles')) return 'motels';
  return 'portal';
};

const getProfileIdFromLocation = (): string | null => {
  const match = window.location.pathname.match(/^\/perfil\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
};

const TAB_TO_PATH: Record<PublicNavTab, string> = {
  portal: '/',
  forum: '/foro',
  stories: '/relatos',
  motels: '/moteles',
};

const safePushPath = (nextPath: string) => {
  try {
    if (window.location.pathname !== nextPath || window.location.hash) {
      window.history.pushState({}, '', nextPath);
    }
  } catch {
    // Ignore restricted history mutations in sandboxed frames
  }
};

export default function App() {
  const { user, favorites, toggleFavorite } = useAuth();

  const [isAdminView, setIsAdminView] = useState<boolean>(() => checkIsAdminRoute());
  const [currentTab, setCurrentTabState] = useState<PublicNavTab>(() => getTabFromLocation());
  const [routeComunaSlug, setRouteComunaSlug] = useState<string | null>(() =>
    getCommuneSlugFromPathname(window.location.pathname)
  );
  const [routeCitySlug, setRouteCitySlug] = useState<string | null>(() =>
    getCitySlugFromPathname(window.location.pathname)
  );
  const [routeRegionSlug, setRouteRegionSlug] = useState<string | null>(() =>
    getRegionSlugFromPathname(window.location.pathname)
  );
  const [routeMotelCitySlug, setRouteMotelCitySlug] = useState<string | null>(() =>
    getMotelCitySlugFromPathname(window.location.pathname)
  );
  const [routeCategory, setRouteCategory] = useState<CategoryType | null>(() =>
    getCategoryFromPathname(window.location.pathname)
  );
  const [pendingProfileId, setPendingProfileId] = useState<string | null>(() =>
    getProfileIdFromLocation()
  );
  const [isAgeVerified, setIsAgeVerified] = useState<boolean>(() => {
    return localStorage.getItem('relaxchiloe_age_verified') === 'true';
  });
  const [selectedRegion, setSelectedRegion] = useState<string>(() => {
    const pathname = window.location.pathname;
    if (getCommuneSlugFromPathname(pathname)) return 'chiloe';
    const initialRegion = getRegionSlugFromPathname(pathname);
    if (initialRegion) return initialRegion;
    const initialCitySlug = getCitySlugFromPathname(pathname);
    if (initialCitySlug) {
      const coreCity = getCityBySlug(initialCitySlug);
      if (coreCity) return coreCity.regionSlug || coreCity.regionId;
      const anyCity = findCityBySlugInChile(initialCitySlug);
      if (anyCity) return anyCity.regionSlug;
    }
    try {
      const saved = localStorage.getItem('relaxchiloe_last_region');
      if (saved && (saved === 'all' || saved === 'chiloe' || findRegionByAny(saved))) {
        return saved;
      }
    } catch {
      // Ignore storage access errors
    }
    return 'all';
  });

  // Real-time Firestore active listings & current user's own listings
  const [liveListings, setLiveListings] = useState<Listing[]>([]);
  const [firestoreSynced, setFirestoreSynced] = useState<boolean>(false);
  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [siteMedia, setSiteMedia] = useState<SiteMediaMap>({});

  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [whatsAppListing, setWhatsAppListing] = useState<Listing | null>(null);
  const [isPublishOpen, setIsPublishOpen] = useState(false);
  const [isMyAdsOpen, setIsMyAdsOpen] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  const persistRegionPreference = useCallback((regionValue: string) => {
    try {
      localStorage.setItem('relaxchiloe_last_region', regionValue);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const setCurrentTab = useCallback((tab: PublicNavTab) => {
    setCurrentTabState(tab);
    setSelectedListing(null);
    setPendingProfileId(null);
    setRouteComunaSlug(null);
    setRouteCitySlug(null);
    setRouteRegionSlug(null);
    setRouteMotelCitySlug(null);
    setRouteCategory(null);
    safePushPath(TAB_TO_PATH[tab]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateToCommune = useCallback((slug: string | null) => {
    setCurrentTabState('portal');
    setSelectedListing(null);
    setPendingProfileId(null);
    setRouteCitySlug(null);
    setRouteRegionSlug(null);
    setRouteMotelCitySlug(null);
    setRouteCategory(null);
    if (slug && getCommuneBySlug(slug)) {
      setSelectedRegion('chiloe');
      setRouteComunaSlug(slug);
      safePushPath(`/chiloe/${slug}`);
    } else {
      setRouteComunaSlug(null);
      safePushPath('/');
    }
  }, []);

  const navigateToCity = useCallback(
    (slug: string | null) => {
      setCurrentTabState('portal');
      setSelectedListing(null);
      setPendingProfileId(null);
      setRouteComunaSlug(null);
      setRouteRegionSlug(null);
      setRouteMotelCitySlug(null);
      setRouteCategory(null);

      if (!slug) {
        setRouteCitySlug(null);
        safePushPath('/');
        return;
      }

      const chiloeCommune = getCommuneBySlug(slug);
      if (chiloeCommune) {
        setSelectedRegion('chiloe');
        setRouteComunaSlug(chiloeCommune.slug);
        safePushPath(`/chiloe/${chiloeCommune.slug}`);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const coreCity = getCityBySlug(slug);
      if (coreCity) {
        setSelectedRegion(coreCity.regionSlug || coreCity.regionId);
        setRouteCitySlug(coreCity.slug);
        safePushPath(`/${coreCity.slug}`);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const anyCity = findCityBySlugInChile(slug);
      if (anyCity) {
        setSelectedRegion(anyCity.regionSlug);
        setRouteCitySlug(anyCity.slug);
        safePushPath(`/${anyCity.slug}`);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      setRouteCitySlug(null);
      safePushPath('/');
    },
    []
  );

  const navigateToRegion = useCallback(
    (regionSlug: string | null) => {
      setCurrentTabState('portal');
      setSelectedListing(null);
      setPendingProfileId(null);
      setRouteComunaSlug(null);
      setRouteCitySlug(null);
      setRouteMotelCitySlug(null);
      setRouteCategory(null);

      if (!regionSlug || regionSlug === 'all') {
        setSelectedRegion('all');
        setRouteRegionSlug(null);
        persistRegionPreference('all');
        safePushPath('/');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (regionSlug === 'chiloe') {
        setSelectedRegion('chiloe');
        setRouteRegionSlug(null);
        persistRegionPreference('chiloe');
        safePushPath('/');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const foundRegion = findRegionByAny(regionSlug);
      if (foundRegion) {
        setSelectedRegion(foundRegion.slug);
        setRouteRegionSlug(foundRegion.slug);
        persistRegionPreference(foundRegion.slug);
        safePushPath(`/region/${foundRegion.slug}`);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      setSelectedRegion('all');
      setRouteRegionSlug(null);
      persistRegionPreference('all');
      safePushPath('/');
    },
    [persistRegionPreference]
  );

  const navigateToMotelsCity = useCallback((slug: string | null) => {
    setCurrentTabState('motels');
    setSelectedListing(null);
    setPendingProfileId(null);
    setRouteComunaSlug(null);
    setRouteCitySlug(null);
    setRouteRegionSlug(null);
    setRouteCategory(null);
    const city = getCityBySlug(slug);
    if (city) {
      setRouteMotelCitySlug(city.slug);
      safePushPath(`/moteles/${city.slug}`);
    } else {
      setRouteMotelCitySlug(null);
      safePushPath('/moteles');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateToCategory = useCallback((categoryId: CategoryType | null) => {
    setCurrentTabState('portal');
    setSelectedListing(null);
    setPendingProfileId(null);
    setRouteComunaSlug(null);
    setRouteCitySlug(null);
    setRouteRegionSlug(null);
    setRouteMotelCitySlug(null);
    if (categoryId && categoryId !== 'todos') {
      setRouteCategory(categoryId);
      safePushPath(getCategoryPath(categoryId));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setRouteCategory(null);
      safePushPath('/');
    }
  }, []);

  const handleRegionChangeFromNavbar = useCallback(
    (nextRegion: string) => {
      navigateToRegion(nextRegion);
    },
    [navigateToRegion]
  );

  // Listen to hash/popstate for clean SEO routes and isolated admin URL (/admin-portal or #/admin)
  useEffect(() => {
    const handleRouteCheck = () => {
      const adminRoute = checkIsAdminRoute();
      setIsAdminView(adminRoute);
      if (!adminRoute) {
        const nextTab = getTabFromLocation();
        const nextProfile = getProfileIdFromLocation();
        const nextComuna = getCommuneSlugFromPathname(window.location.pathname);
        const nextCity = getCitySlugFromPathname(window.location.pathname);
        const nextRegion = getRegionSlugFromPathname(window.location.pathname);
        const nextMotelCity = getMotelCitySlugFromPathname(window.location.pathname);
        const nextCategory = getCategoryFromPathname(window.location.pathname);
        setCurrentTabState(nextTab);
        setPendingProfileId(nextProfile);
        setRouteComunaSlug(nextComuna);
        setRouteCitySlug(nextCity);
        setRouteRegionSlug(nextRegion);
        setRouteMotelCitySlug(nextMotelCity);
        setRouteCategory(nextCategory);
        if (nextComuna) {
          setSelectedRegion('chiloe');
        } else if (nextRegion) {
          setSelectedRegion(nextRegion);
        } else if (nextCity) {
          const matchedCity = getCityBySlug(nextCity);
          if (matchedCity) {
            setSelectedRegion(matchedCity.regionSlug || matchedCity.regionId);
          } else {
            const anyCity = findCityBySlugInChile(nextCity);
            if (anyCity) setSelectedRegion(anyCity.regionSlug);
          }
        }
        if (!nextProfile) setSelectedListing(null);
      }
    };
    window.addEventListener('hashchange', handleRouteCheck);
    window.addEventListener('popstate', handleRouteCheck);
    return () => {
      window.removeEventListener('hashchange', handleRouteCheck);
      window.removeEventListener('popstate', handleRouteCheck);
    };
  }, []);

  // Hidden keyboard shortcut for the owner: Ctrl + Alt + A
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.altKey && (e.key === 'a' || e.key === 'A')) {
        e.preventDefault();
        safePushPath('/admin-portal');
        setIsAdminView(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Subscribe to public active listings & official site media videos
  useEffect(() => {
    const unsubscribe = subscribeActiveListings((items) => {
      setLiveListings(items);
      setFirestoreSynced(true);
    });
    const unsubscribeMedia = subscribeSiteMedia(setSiteMedia);
    return () => {
      unsubscribe();
      unsubscribeMedia();
    };
  }, []);

  // Subscribe to authenticated advertiser's own listings
  useEffect(() => {
    if (!user) {
      setMyListings([]);
      return;
    }
    const unsubscribe = subscribeMyListings(user.uid, setMyListings);
    return () => unsubscribe();
  }, [user?.uid]);

  // Display live SQLite listings directly (zero mock/demo profiles)
  const publicListings = useMemo(() => liveListings, [liveListings]);

  // Sync deep-linked /perfil/:id route to selectedListing
  useEffect(() => {
    if (!pendingProfileId) return;
    const match = publicListings.find((item) => item.id === pendingProfileId);
    if (match) {
      setSelectedListing(match);
      setPendingProfileId(null);
    }
  }, [pendingProfileId, publicListings]);

  // Keep selectedListing fresh if updated in real time
  useEffect(() => {
    if (!selectedListing) return;
    const updated = publicListings.find((l) => l.id === selectedListing.id);
    if (updated) setSelectedListing(updated);
  }, [publicListings]);

  // Dynamic SEO document title, meta description & canonical URL sync
  useEffect(() => {
    if (isAdminView) {
      syncClientSeoMeta({
        title: 'Consola Privada — RelaxChiloé',
        description: 'Acceso restringido de administración RelaxChiloé.',
        canonicalPath: '/admin-portal',
        robots: 'noindex, nofollow',
      });
      return;
    }
    if (selectedListing) {
      const shortComuna = selectedListing.comuna.replace(/\s*\(.*?\)\s*/g, '').trim();
      const matchedRegion = findRegionByAny(selectedListing.regionSlug || selectedListing.region);
      const locationTail = matchedRegion ? matchedRegion.shortName : 'Chile';
      syncClientSeoMeta({
        title: `${selectedListing.name} (${selectedListing.age}) en ${shortComuna}, ${locationTail} | RelaxChiloé`,
        description: `${selectedListing.title} · Perfil verificado E-KYC en ${shortComuna}, ${locationTail}. Contacto directo por WhatsApp en RelaxChiloé (+18).`,
        canonicalPath: `/perfil/${selectedListing.id}`,
      });
      return;
    }
    if (currentTab === 'portal' && routeCitySlug) {
      const city = getCityBySlug(routeCitySlug);
      if (city) {
        syncClientSeoMeta({
          title: city.title,
          description: city.metaDescription,
          canonicalPath: `/${city.slug}`,
        });
        return;
      }
      const anyCity = findCityBySlugInChile(routeCitySlug);
      if (anyCity) {
        const hasActiveInCity = publicListings.some((l) => matchesCityFilter(l, anyCity.slug));
        syncClientSeoMeta({
          title: `RelaxChiloé | Avisos y Acompañantes en ${anyCity.name} (+18)`,
          description: `Perfiles independientes verificados E-KYC en ${anyCity.name}, ${anyCity.regionName}. Contacto directo por WhatsApp y privacidad en todo Chile (+18).`,
          canonicalPath: `/${anyCity.slug}`,
          robots: hasActiveInCity ? 'index, follow' : 'noindex, follow',
        });
        return;
      }
    }
    if (currentTab === 'portal' && routeRegionSlug) {
      const regionEntry = findRegionByAny(routeRegionSlug);
      if (regionEntry) {
        const hasActiveInRegion =
          regionEntry.slug === 'los-lagos' ||
          publicListings.some((l) => matchesRegionFilter(l, regionEntry.slug));
        syncClientSeoMeta({
          title: `RelaxChiloé | Avisos Verificados en ${regionEntry.shortName} (+18)`,
          description: `Directorio verificado E-KYC para adultos (+18) en ${regionEntry.name}: ${regionEntry.cities
            .slice(0, 5)
            .map((c) => c.name)
            .join(', ')} y alrededores.`,
          canonicalPath: `/region/${regionEntry.slug}`,
          robots: hasActiveInRegion ? 'index, follow' : 'noindex, follow',
        });
        return;
      }
    }
    if (currentTab === 'motels' && routeMotelCitySlug) {
      const city = getCityBySlug(routeMotelCitySlug);
      if (city) {
        syncClientSeoMeta({
          title: city.motelTitle,
          description: city.motelDescription,
          canonicalPath: `/moteles/${city.slug}`,
        });
        return;
      }
    }
    if (currentTab === 'portal' && routeComunaSlug) {
      const commune = getCommuneBySlug(routeComunaSlug);
      if (commune) {
        syncClientSeoMeta({
          title: `Avisos Verificados y Acompañantes en ${commune.label}, Chiloé | RelaxChiloé`,
          description: `${commune.summary} Directorio exclusivo +18 con verificación E-KYC en ${commune.label}, Chiloé.`,
          canonicalPath: `/chiloe/${commune.slug}`,
        });
        return;
      }
    }
    if (currentTab === 'portal' && routeCategory && routeCategory !== 'todos') {
      const section = EXACT_RELAX_SECTIONS.find((s) => s.id === routeCategory);
      if (section) {
        syncClientSeoMeta({
          title: `${section.title} en Todo Chile y Chiloé | RelaxChiloé`,
          description: `${section.subtitle} Perfiles verificados E-KYC mayores de 18 años en las 16 regiones de Chile.`,
          canonicalPath: getCategoryPath(routeCategory),
        });
        return;
      }
    }

    const tabSeo: Record<PublicNavTab, { title: string; description: string; path: string }> = {
      portal: {
        title: 'RelaxChiloé | Avisos Verificados y Acompañantes en Todo Chile (+18)',
        description:
          'Directorio exclusivo para mayores de 18 años en las 16 regiones de Chile: perfiles verificados E-KYC en Chiloé, Santiago, Viña del Mar, Concepción, Puerto Montt, Punta Arenas y todo el país.',
        path: '/',
      },
      forum: {
        title: 'Foro Comunitario y Seguridad Adulta en Chile | RelaxChiloé',
        description:
          'Reseñas verificadas, recomendaciones de privacidad y comunidad adulta (+18) en Chiloé y las 16 regiones de Chile.',
        path: '/foro',
      },
      stories: {
        title: 'Relatos y Experiencias Reales en Chile y Chiloé | RelaxChiloé',
        description:
          'Crónicas editoriales y relatos privados de la comunidad adulta (+18) desde Chiloé hasta el norte y sur de Chile.',
        path: '/relatos',
      },
      motels: {
        title: 'Guía de Moteles y Cabañas Discretas en Chiloé y Todo Chile | RelaxChiloé',
        description:
          'Selección curada de moteles, cabañas privadas y suites con estacionamiento discreto en Chiloé, Santiago, Viña del Mar, Concepción, Puerto Montt y todo Chile.',
        path: '/moteles',
      },
    };
    const meta = tabSeo[currentTab];
    syncClientSeoMeta({
      title: meta.title,
      description: meta.description,
      canonicalPath: meta.path,
    });
  }, [
    currentTab,
    selectedListing,
    isAdminView,
    routeComunaSlug,
    routeCitySlug,
    routeRegionSlug,
    routeMotelCitySlug,
    routeCategory,
    publicListings,
  ]);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => {
      setNotification(null);
    }, 3800);
  };

  const handleConfirmAge = () => {
    setIsAgeVerified(true);
    localStorage.setItem('relaxchiloe_age_verified', 'true');
  };

  const handleToggleFavorite = async (id: string) => {
    const added = await toggleFavorite(id);
    showNotification(added ? 'Perfil guardado en tus Favoritas.' : 'Perfil quitado de Favoritas.');
  };

  const handleSelectListing = (listing: Listing) => {
    setSelectedListing(listing);
    safePushPath(`/perfil/${listing.id}`);
    if (listing.ownerId) {
      recordListingView(listing.id);
    }
  };

  const handleCloseListing = () => {
    setSelectedListing(null);
    if (currentTab === 'portal' && routeCitySlug) {
      safePushPath(`/${routeCitySlug}`);
    } else if (currentTab === 'portal' && routeRegionSlug) {
      safePushPath(`/region/${routeRegionSlug}`);
    } else if (currentTab === 'portal' && routeComunaSlug) {
      safePushPath(`/chiloe/${routeComunaSlug}`);
    } else if (currentTab === 'portal' && routeCategory && routeCategory !== 'todos') {
      safePushPath(getCategoryPath(routeCategory));
    } else if (currentTab === 'motels' && routeMotelCitySlug) {
      safePushPath(`/moteles/${routeMotelCitySlug}`);
    } else {
      safePushPath(TAB_TO_PATH[currentTab]);
    }
  };

  const handleWhatsAppClick = (listing: Listing) => {
    setWhatsAppListing(listing);
    if (listing.ownerId) {
      recordListingWhatsAppClick(listing.id);
    }
  };

  // Lazy-loaded Isolated External Admin Portal (Owner RBAC Only)
  if (isAdminView) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#09080A] text-[#F5F1EB] flex items-center justify-center p-6">
            <div className="text-center space-y-2">
              <div className="w-8 h-8 border-2 border-[#D4AF37] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-[#A69F96]">Cargando consola segura...</p>
            </div>
          </div>
        }
      >
        <ExternalAdminPortal
          onExitAdmin={() => {
            safePushPath('/');
            setIsAdminView(false);
          }}
        />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-[#09080A] text-[#F5F1EB] flex flex-col font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Age Gate Disclaimer (+18 Modal) */}
      <AgeGateModal isOpen={!isAgeVerified} onConfirm={handleConfirmAge} />

      {/* Dual Auth Modal (Google + Email/Password with mandatory verification) */}
      <AuthModal />

      {/* Main Navbar + Mobile Bottom Tab Bar (Panel Admin visible exclusively to authenticated admins) */}
      <Navbar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        selectedRegion={selectedRegion}
        setSelectedRegion={handleRegionChangeFromNavbar}
        listings={publicListings}
        onOpenPublish={() => setIsPublishOpen(true)}
        onOpenMyAds={() => setIsMyAdsOpen(true)}
        onOpenAdmin={() => {
          safePushPath('/admin-portal');
          setIsAdminView(true);
        }}
        myAdsCount={myListings.length}
      />

      {/* Toast Notification Banner */}
      {notification && (
        <div className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 bg-[#1A171D] text-[#F5F1EB] px-5 py-3 rounded-xl shadow-2xl border border-[#D4AF37]/45 text-xs sm:text-sm font-medium flex items-center gap-2 max-w-[calc(100vw-2rem)]">
          <span>{notification}</span>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1">
        {currentTab === 'portal' && (
          <PortalDirectoryView
            listings={publicListings}
            siteMedia={siteMedia}
            selectedRegion={selectedRegion}
            setSelectedRegion={setSelectedRegion}
            routeComunaSlug={routeComunaSlug}
            routeCitySlug={routeCitySlug}
            routeRegionSlug={routeRegionSlug}
            routeCategory={routeCategory}
            onNavigateCommune={navigateToCommune}
            onNavigateCity={navigateToCity}
            onNavigateRegion={navigateToRegion}
            onNavigateCategory={navigateToCategory}
            onNavigateMotelsCity={navigateToMotelsCity}
            onSelectListing={handleSelectListing}
            onWhatsAppClick={handleWhatsAppClick}
            onOpenPublish={() => setIsPublishOpen(true)}
            onOpenForum={() => setCurrentTab('forum')}
            onOpenStories={() => setCurrentTab('stories')}
            onOpenMotels={() => navigateToMotelsCity(null)}
            favorites={favorites}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        <Suspense
          fallback={
            <div className="py-20 flex items-center justify-center">
              <div className="w-7 h-7 border-2 border-[#D4AF37] border-t-transparent rounded-full animate-spin" />
            </div>
          }
        >
          {currentTab === 'forum' && <ForumSectionView onNotify={showNotification} />}

          {currentTab === 'stories' && <StoriesSectionView />}

          {currentTab === 'motels' && (
            <MotelGuideView
              citySlug={routeMotelCitySlug}
              onSelectCityMotels={navigateToMotelsCity}
              onOpenCityDirectory={navigateToCity}
            />
          )}
        </Suspense>
      </main>

      {/* Public Modals */}
      <ListingDetailModal
        listing={selectedListing}
        onClose={handleCloseListing}
        onWhatsAppClick={handleWhatsAppClick}
        onNotify={showNotification}
        onOpenMotels={() => setCurrentTab('motels')}
      />

      <WhatsAppSimulationModal
        listing={whatsAppListing}
        onClose={() => setWhatsAppListing(null)}
      />

      {isPublishOpen && (
        <Suspense fallback={null}>
          <PublishModal
            isOpen={isPublishOpen}
            onClose={() => setIsPublishOpen(false)}
            onSubmittedSuccess={(adName) => {
              showNotification(
                `Solicitud de "${adName}" enviada a revisión E-KYC. Puedes seguir su estado en Mis Anuncios.`
              );
            }}
          />
        </Suspense>
      )}

      {user && isMyAdsOpen && (
        <Suspense fallback={null}>
          <AdvertiserDashboardModal
            isOpen={isMyAdsOpen}
            onClose={() => setIsMyAdsOpen(false)}
            myListings={myListings}
            userEmail={user.email || ''}
            onOpenPublish={() => {
              setIsMyAdsOpen(false);
              setIsPublishOpen(true);
            }}
            onNotify={showNotification}
          />
        </Suspense>
      )}

      {/* Subtle hidden sync marker (no telemetry shown in UI) */}
      <span className="sr-only" data-synced={firestoreSynced ? 'true' : 'false'} />
    </div>
  );
}
