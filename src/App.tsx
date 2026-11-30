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
import { Listing } from './types';
import { useAuth } from './contexts/AuthContext';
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
  const [pendingProfileId, setPendingProfileId] = useState<string | null>(() =>
    getProfileIdFromLocation()
  );
  const [isAgeVerified, setIsAgeVerified] = useState<boolean>(() => {
    return localStorage.getItem('relaxchiloe_age_verified') === 'true';
  });
  const [selectedRegion, setSelectedRegion] = useState<string>('chiloe');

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

  const setCurrentTab = useCallback((tab: PublicNavTab) => {
    setCurrentTabState(tab);
    setSelectedListing(null);
    setPendingProfileId(null);
    safePushPath(TAB_TO_PATH[tab]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Listen to hash/popstate for clean SEO routes and isolated admin URL (/admin-portal or #/admin)
  useEffect(() => {
    const handleRouteCheck = () => {
      const adminRoute = checkIsAdminRoute();
      setIsAdminView(adminRoute);
      if (!adminRoute) {
        setCurrentTabState(getTabFromLocation());
        setPendingProfileId(getProfileIdFromLocation());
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

  // Dynamic SEO document title
  useEffect(() => {
    if (isAdminView) {
      document.title = 'Consola Privada — RelaxChiloé';
      return;
    }
    if (selectedListing) {
      document.title = `${selectedListing.name} en ${selectedListing.comuna} — RelaxChiloé (+18)`;
      return;
    }
    const titles: Record<PublicNavTab, string> = {
      portal: 'RelaxChiloé — Directorio Clasificado de Lujo en Chiloé (+18)',
      forum: 'Foro & Seguridad Comunitaria — RelaxChiloé',
      stories: 'Relatos & Experiencias en Chiloé — RelaxChiloé',
      motels: 'Guía de Moteles & Cabañas Privadas en Chiloé — RelaxChiloé',
    };
    document.title = titles[currentTab];
  }, [currentTab, selectedListing, isAdminView]);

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
    safePushPath(TAB_TO_PATH[currentTab]);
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
        setSelectedRegion={setSelectedRegion}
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
            onSelectListing={handleSelectListing}
            onWhatsAppClick={handleWhatsAppClick}
            onOpenPublish={() => setIsPublishOpen(true)}
            onOpenForum={() => setCurrentTab('forum')}
            onOpenStories={() => setCurrentTab('stories')}
            onOpenMotels={() => setCurrentTab('motels')}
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

          {currentTab === 'motels' && <MotelGuideView />}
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
